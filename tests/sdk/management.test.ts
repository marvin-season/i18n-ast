import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { messageId } from "@marvin-season/i18n-ast";
import {
  createCatalogClient,
  CatalogRequestError,
  type CatalogDraft,
} from "@marvin-season/i18n-ast/admin";
import {
  catalogHandlers,
  createCatalogStore,
  getTranslations,
  projectStore,
  type CatalogState,
} from "@marvin-season/i18n-ast/server";

const locales = {
  zh: { label: "中文" },
  en: { label: "English" },
  ja: { label: "日本語" },
};
const draft: CatalogDraft = {
  source: "你好，{{name}}",
  meaning: "问候",
  locale: "en",
  text: "Hello, {{name}}",
};
const id = messageId(draft.source, draft.meaning);
const endpoint = "https://example.com/api/catalog";

// Exercise the public HTTP contract without a database driver or a listening socket.
function client(handlers = catalogHandlers) {
  return createCatalogClient(endpoint, (url, init) => {
    const request = new Request(url, init);
    return init.method === "POST"
      ? handlers.POST(request)
      : handlers.GET(request);
  });
}

let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "i18n-management-"));
  writeFileSync(join(directory, "locales.json"), JSON.stringify(locales));
  vi.stubEnv("TEST_CATALOG", join(directory, "state.json"));
  vi.stubEnv("I18N_CONFIG", resolve("tests/fixture.ts"));
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

it("shares CRUD, preview and published history across independent clients", async () => {
  const editor = client();
  const review = client();
  const empty = await editor.list();
  expect(empty.paging.total).toBe(0);
  const created = await editor.create(draft, empty.editVersion);
  const entry = await review.get(id);
  expect(entry.message.translations).toEqual({ en: draft.text });
  expect(entry.editVersion).toBe(created.editVersion);
  const filtered = await editor.list({
    locale: "en",
    q: "Hello, {{name}}",
    filter: "pending",
    size: 10,
  });
  expect(filtered.paging.ids).toEqual([id]);
  const live = async () => getTranslations(await (await projectStore()).read());
  expect((await live()).messages.en[id]).toBeUndefined();
  const changes = await review.preview();
  expect(changes.rows.find((row) => row.code === "en")?.added).toBe(1);
  const first = await review.publish(changes.editVersion);
  expect(first.revision?.version).toBe(1);
  expect((await live()).messages.en[id]).toBe(draft.text);
  const duplicate = await review.publish(first.editVersion);
  expect(duplicate.editVersion).toBe(first.editVersion);
  expect(duplicate.revision?.version).toBe(1);
  await expect(
    editor.update(id, draft, entry.editVersion),
  ).rejects.toMatchObject({ status: 409 });
  const edited = await editor.update(
    id,
    { ...draft, text: "Hi, {{name}}" },
    first.editVersion,
  );
  expect((await live()).messages.en[id]).toBe(draft.text);
  const second = await review.publish(edited.editVersion);
  expect(second.revision?.version).toBe(2);
  const history = await review.preview(1);
  const released = await review.release(1, history.editVersion);
  expect(released.revision?.version).toBe(3);
  expect((await live()).messages.en[id]).toBe(draft.text);
  expect((await editor.get(id)).message.translations.en).toBe("Hi, {{name}}");
  const archived = await editor.archive(id, released.editVersion, {
    filter: "archived",
  });
  expect(archived.paging.ids).toEqual([id]);
  const restored = await editor.restore(id, archived.editVersion);
  expect(restored.paging.ids).toEqual([id]);
  const removed = await editor.delete(id, restored.editVersion);
  expect(removed.paging.total).toBe(0);
  await expect(editor.get(id)).rejects.toMatchObject({ status: 404 });
  expect((await live()).messages.en[id]).toBe(draft.text);
  await review.publish(removed.editVersion);
  expect((await live()).messages.en[id]).toBeUndefined();
});

it("uses an injected adapter and enforces validation, source ownership and atomic edits", async () => {
  let state: CatalogState | undefined;
  const store = createCatalogStore(
    {
      async read() {
        return structuredClone(state);
      },
      async compareAndSet(expected, next) {
        if (state?.editVersion !== expected) return false;
        state = structuredClone(next);
        return true;
      },
    },
    locales,
  );
  const api = client(store.catalogHandlers);
  await store.sync(
    new Map([
      [
        id,
        {
          source: draft.source,
          meaning: draft.meaning,
          references: [{ file: "src/App.tsx", line: 1, column: 1 }],
        },
      ],
    ]),
  );
  const record = await api.get(id);
  await expect(
    api.update(id, { ...draft, text: "missing variable" }, record.editVersion),
  ).rejects.toMatchObject({ status: 422 });
  await expect(
    api.create({ ...draft, locale: "fr" }, record.editVersion),
  ).rejects.toMatchObject({ status: 422 });
  await expect(api.delete(id, record.editVersion)).rejects.toMatchObject({
    status: 422,
  });
  const responses = await Promise.allSettled([
    api.update(id, draft, record.editVersion),
    api.update(id, { ...draft, text: "Hi, {{name}}" }, record.editVersion),
  ]);
  expect(responses.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const failed = responses.find((r) => r.status === "rejected");
  expect(failed?.reason).toBeInstanceOf(CatalogRequestError);
  expect(failed?.reason.status).toBe(409);
  const latest = await api.get(id);
  await api.update(
    id,
    { ...draft, locale: "ja", text: "こんにちは、{{name}}" },
    latest.editVersion,
  );
  expect((await api.get(id)).message.translations).toMatchObject({
    en: latest.message.translations.en,
    ja: "こんにちは、{{name}}",
  });
});

it("does not enable management or modify the file catalog without an adapter", async () => {
  const config = join(directory, "i18n.config.ts");
  writeFileSync(
    config,
    'export default {sourceLocale:"zh",locales:{zh:{label:"中文"}}}',
  );
  const path = join(directory, "catalog.json");
  writeFileSync(path, "unchanged");
  vi.stubEnv("I18N_CONFIG", config);
  await expect(client().list()).rejects.toMatchObject({ status: 404 });
  await expect(client().create(draft, 0)).rejects.toMatchObject({
    status: 404,
  });
  expect(readFileSync(path, "utf8")).toBe("unchanged");
});
