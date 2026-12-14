import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { messageId } from "@marvin-season/i18n-ast";
import {
  createCatalogClient,
  createCatalogStore,
} from "@marvin-season/i18n-ast/admin";
import {
  parseCatalog,
  serializeCatalog,
} from "@marvin-season/i18n-ast/catalog";
import { messagesFromCatalog } from "@marvin-season/i18n-ast/resources";
import { catalogFile } from "../scripts/catalog-file.ts";
import locales from "../catalog/locales.json";

function editor(file: string) {
  const { catalogHandlers } = createCatalogStore(catalogFile(file), locales);
  return createCatalogClient("http://localhost/api/catalog/", (url, init) => {
    const request = new Request(url, init);
    return init.method === "POST"
      ? catalogHandlers.POST(request)
      : catalogHandlers.GET(request);
  });
}

it("persists local edits across restarts and rescans, rejecting stale or invalid writes", async ({
  onTestFinished,
}) => {
  const directory = mkdtempSync(join(tmpdir(), "catalog-file-"));
  onTestFinished(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, "catalog.json");
  const store = createCatalogStore(catalogFile(path), locales);
  const source = "你好，{{name}}";
  const id = messageId(source);
  const scan = (line: number) =>
    store.sync(
      new Map([
        [
          id,
          {
            source,
            meaning: "",
            references: [{ file: "src/index.tsx", line, column: 1 }],
          },
        ],
      ]),
    );
  await scan(1);
  const draft = { source, meaning: "", locale: "en", text: "Hi, {{name}}" };
  const first = editor(path);
  const second = editor(path);
  const { editVersion } = await first.get(id);
  const saved = await first.update(id, draft, editVersion);
  await expect(
    second.update(id, { ...draft, text: "Hey, {{name}}" }, editVersion),
  ).rejects.toMatchObject({ status: 409 });
  expect((await editor(path).get(id)).editVersion).toBe(saved.editVersion);
  await scan(2);
  const current = await editor(path).get(id);
  expect(current.message.references[0].line).toBe(2);
  const read = () => readFileSync(path, "utf8");
  const before = read();
  expect(messagesFromCatalog(parseCatalog(before), locales).en[id]).toBe(
    draft.text,
  );
  await expect(
    first.update(id, { ...draft, text: "Hi" }, current.editVersion),
  ).rejects.toMatchObject({ status: 422 });
  expect(read()).toBe(before);
  const manual = parseCatalog(before);
  manual.messages[id].translations.en = "Welcome, {{name}}";
  writeFileSync(path, serializeCatalog(manual));
  await expect(
    second.update(id, draft, current.editVersion),
  ).rejects.toMatchObject({ status: 409 });
  expect(parseCatalog(read())).toEqual(manual);
});
