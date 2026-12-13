import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "../src/app/api/catalog/route.ts";
import HomePage from "../src/app/[locale]/page.tsx";
import CartPage from "../src/app/[locale]/examples/cart/page.tsx";
import MeetingPage from "../src/app/[locale]/examples/meeting/page.tsx";
import RootLayout from "../src/app/[locale]/layout.tsx";
import type { CatalogAction, CatalogView } from "@marvin-season/i18n-ast/admin";
import { messageId } from "@marvin-season/i18n-ast/core";
import { readCatalog, updateCatalog } from "@marvin-season/i18n-ast/server";
import { mergeExtraction } from "@marvin-season/i18n-ast/catalog";
import { scanSources } from "@marvin-season/i18n-ast/extract";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ refresh: vi.fn() }),
}));

const props = (locale: string) => ({ params: Promise.resolve({ locale }) });
vi.mock("../src/i18n/generated/messages.json", () => ({
  default: { pinned: false, revision: 0, messages: { zh: {} } },
}));

const { messages } = scanSources(process.cwd());
let directory: string;
let path: string;
const initial = {
  zh: { label: "简体中文" },
  en: { label: "English" },
  ja: { label: "日本語" },
};
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "i18n-locales-"));
  path = join(directory, "locales.json");
  writeFileSync(path, JSON.stringify(initial));
  vi.stubEnv("I18N_LOCALES", path);
  vi.stubEnv("I18N_DB", join(directory, "catalog.sqlite"));
  updateCatalog((catalog) => mergeExtraction(catalog, messages));
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

async function send(command: CatalogAction, status = 200) {
  const { editVersion } = await GET(
    new Request("http://localhost/api/catalog"),
  ).json();
  const response = await POST(
    new Request("http://localhost/api/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ command, editVersion }),
    }),
  );
  expect(response.status).toBe(status);
  return (await response.json()) as CatalogView;
}
async function home(locale = "ko") {
  return renderToStaticMarkup(
    await RootLayout({
      ...props(locale),
      children: await HomePage(props(locale)),
    }),
  );
}
const korean = { code: "ko", label: "한국어", formatLocale: "ko-KR" };
function translate(source: string, locale: string, text: string) {
  return send({
    action: "save",
    id: messageId(source),
    draft: { source, meaning: "", locale, text },
  });
}
it("uses the selected language and formats totals and local dates across example pages", async () => {
  await translate("无线耳机", "en", "Wireless headphones");
  await send({ action: "publish" });

  const cart = renderToStaticMarkup(await CartPage(props("en")));
  expect(cart).toContain('href="/en/examples/meeting"');
  expect(cart).toContain("Wireless headphones");
  expect(cart).toContain("CN¥366.00");
  const meeting = renderToStaticMarkup(await MeetingPage(props("en")));
  expect(meeting).toContain('href="/en/examples/cart"');
  expect(meeting).toContain("Tuesday, December 15, 2026");
  expect(meeting).toContain("Wednesday, December 16, 2026");
});
it("uses one live configuration for the admin, SSR, routes and published translations", async () => {
  const source = "用原文写 React";
  const id = messageId(source);
  const original = readCatalog().catalog.messages[id].translations;
  const save = (text: string) => translate(source, "ko", text);
  const title = (markup: string) => markup.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1];

  await expect(home()).rejects.toThrow();
  expect(await home("zh")).toContain('<html lang="zh">');
  await send({ action: "addLocale", draft: korean });
  expect(JSON.parse(readFileSync(path, "utf8")).ko.label).toBe("한국어");
  expect(await home("zh")).toContain('href="/ko"');
  const builtin = "내 언어로 React 작성하기";
  const edited = "원문으로 React를 작성하세요";
  await save(edited);
  expect(readCatalog().catalog.messages[id].translations).toEqual({
    ...original,
    ko: edited,
  });
  const draft = await home();
  expect(title(draft)).toBe(builtin);
  expect(draft).toContain(edited);
  const published = await send({ action: "publish" });
  expect((await send({ action: "publish" })).revision).toEqual(
    published.revision,
  );

  const html = await home();
  expect(html).toContain('<html lang="ko">');
  expect(html).toContain('value="ko" selected="">한국어');
  expect(html).toContain('id="catalog"');
  expect(title(html)).toBe(edited);

  writeFileSync(path, JSON.stringify({ zh: initial.zh }));
  const sourceOnly = await home("zh");
  expect(sourceOnly).not.toContain('href="/ko"');
  expect(sourceOnly).toContain("暂无目标语种");
  await expect(home()).rejects.toThrow();
  writeFileSync(
    path,
    JSON.stringify({ zh: initial.zh, ko: { label: "한국어" } }),
  );
  expect(title(await home())).toBe(edited);
  await save("");
  await send({ action: "publish" });
  expect(title(await home())).toBe(builtin);
  expect(readCatalog().catalog.messages[id].translations).toEqual(original);
});

it("rejects duplicate and invalid locales, unknown targets and broken placeholders", async () => {
  for (const code of ["zh", "JA", "bad_code"])
    await send({ action: "addLocale", draft: { ...korean, code } }, 422);
  await send(
    { action: "addLocale", draft: { ...korean, formatLocale: "!" } },
    422,
  );
  for (const locale of ["zh", "ko", "ja"])
    await send(
      {
        action: "save",
        draft: { source: "你好，{{name}}", meaning: "", locale, text: "hello" },
      },
      422,
    );
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(initial);
});

it("clears one translation without changing other languages", async () => {
  await translate("用原文写 React", "ja", "原文で React を書く");
  await translate("用原文写 React", "en", "Write React in your language");
  await send({ action: "publish" });
  const id = messageId("用原文写 React");
  const { ja, ...others } = readCatalog().catalog.messages[id].translations;
  expect(ja).toBe("原文で React を書く");
  await send({
    action: "save",
    id,
    draft: { source: "用原文写 React", meaning: "", locale: "ja", text: "" },
  });
  await send({ action: "publish" });
  expect(
    readCatalog().catalog.revisions.at(-1)?.translations.ja?.[id],
  ).toBeUndefined();
  expect(readCatalog().catalog.messages[id].translations).toEqual(others);
});

it("guards stale writes, merges retries, and rejects removed targets", async () => {
  const source = "国际化演示",
    id = messageId(source);
  const save = (locale: string, text: string): CatalogAction => ({
    action: "save",
    id,
    draft: { source, meaning: "", locale, text },
  });
  const old = readCatalog().editVersion;
  await send(save("en", "Demo"));
  for (const command of [
    save("en", "Other"),
    save("ja", "デモ"),
    { ...save("ja", "別"), id: messageId("用原文写 React") },
  ]) {
    const stale = await POST(
      new Request("http://localhost/api/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command, editVersion: old }),
      }),
    );
    expect(stale.status).toBe(409);
  }
  await send(save("ja", "デモ"));
  expect(readCatalog().catalog.messages[id].translations).toMatchObject({
    en: "Demo",
    ja: "デモ",
  });
  writeFileSync(path, JSON.stringify({ zh: initial.zh, en: initial.en }));
  await send(save("ja", "Overwrite"), 410);
  await send(
    {
      ...save("en", "Missing"),
      action: "save",
      id: messageId("removed"),
      draft: { source, meaning: "", locale: "en", text: "Missing" },
    },
    410,
  );
  expect(readCatalog().catalog.messages[id].translations.en).toBe("Demo");
});

it("paginates and finds candidates, compares versions and retains drafts", async () => {
  await translate("国际化演示", "en", "Internationalization demo");
  await send({ action: "publish" });
  const get = (query: string) =>
    GET(new Request("http://localhost/api/catalog?" + query)).json();
  const page = await get("page=2&size=10");
  expect(page.paging.total).toBeGreaterThan(20);
  expect(Object.keys(page.messages)).toHaveLength(10);
  const source = "国际化演示！",
    id = messageId(source);
  const base = readCatalog().catalog.revisions;
  const save = (text: string) =>
    send({
      action: "save",
      id,
      draft: { source, meaning: "", locale: "en", text },
    });
  await send({
    action: "save",
    draft: { source, meaning: "", locale: "en", text: "" },
  });
  const rows = await get("locale=en&candidates=" + encodeURIComponent(id));
  expect(rows[0].source).toBe("国际化演示");
  await save(rows[0].text);
  const filtered = await get(
    "q=" + encodeURIComponent(source) + "&filter=pending&locale=en",
  );
  expect(filtered.paging.total).toBe(1);
  await send({ action: "publish" });
  await save("local draft");
  const compare = await get("preview&target=" + base.length);
  expect(
    compare.rows.find((r: { code: string }) => r.code === "en").details,
  ).toContainEqual(expect.objectContaining({ id, reason: "移除" }));
  await send({ action: "release", version: base.length });
  const result = readCatalog().catalog;
  expect(result.revisions.slice(0, base.length)).toEqual(base);
  expect(result.revisions.at(-1)?.translations).toEqual(
    base.at(-1)?.translations,
  );
  expect(result.revisions).toHaveLength(base.length + 2);
  expect(result.messages[id].translations.en).toBe("local draft");
});
