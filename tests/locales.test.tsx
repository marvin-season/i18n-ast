import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "../src/app/api/catalog/route.ts";
import HomePage from "../src/app/[locale]/page.tsx";
import CartPage from "../src/app/[locale]/examples/cart/page.tsx";
import MeetingPage from "../src/app/[locale]/examples/meeting/page.tsx";
import AdminPage from "../src/app/admin/page.tsx";
import AdminLocalePage from "../src/app/[locale]/admin/page.tsx";
import CatalogAdmin from "../src/admin/CatalogAdmin.tsx";
import RootLayout from "../src/app/[locale]/layout.tsx";
import type { CatalogAction, CatalogView } from "@marvin-season/i18n-ast/admin";
import { messageId } from "@marvin-season/i18n-ast/core";
import { projectStore } from "@marvin-season/i18n-ast/server";
import fixture from "./fixture.ts";
import { resolve } from "node:path";
const readCatalog = () => fixture.adapter.read();
import { mergeExtraction } from "@marvin-season/i18n-ast/catalog";
import { scanSources } from "@marvin-season/i18n-ast/extract";

const props = (locale: string) => ({ params: Promise.resolve({ locale }) });

const { messages } = scanSources(process.cwd());
let directory: string;
let path: string;
const initial = {
  zh: { label: "简体中文" },
  en: { label: "English" },
  ja: { label: "日本語" },
};
beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), "i18n-locales-"));
  path = join(directory, "locales.json");
  writeFileSync(path, JSON.stringify(initial));
  vi.stubEnv("I18N_CONFIG", resolve("tests/fixture.ts"));
  vi.stubEnv("TEST_CATALOG", join(directory, "state.json"));
  await (
    await projectStore()
  ).updateCatalog((catalog) => mergeExtraction(catalog, messages));
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

async function send(command: CatalogAction, status = 200) {
  const { editVersion } = await (
    await GET(new Request("http://localhost/api/catalog"))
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
  const source = "按版本发布";
  const id = messageId(source);
  const original = (await readCatalog())!.catalog.messages[id].translations;
  const save = (text: string) =>
    send({
      action: "save",
      id,
      draft: { source, meaning: "", locale: "ko", text },
    });
  await expect(home()).rejects.toThrow();
  expect(await home("zh")).toContain('<html lang="zh">');
  await send({ action: "addLocale", draft: korean });
  expect((await readCatalog())!.locales.ko.label).toBe("한국어");
  expect(renderToStaticMarkup(await AdminPage())).toContain(
    'value="ko">한국어',
  );
  await save("버전 관리 및 게시");
  expect((await readCatalog())!.catalog.messages[id].translations).toEqual({
    ...original,
    ko: "버전 관리 및 게시",
  });
  expect(await home()).toContain("버전별 게시");
  expect(await home()).not.toContain("버전 관리 및 게시");
  const published = await send({ action: "publish" });
  expect((await send({ action: "publish" })).revision).toEqual(
    published.revision,
  );
  const html = await home();
  expect(html).toContain('<html lang="ko">');
  expect(html).toContain('value="ko" selected="">한국어');
  expect(html).toContain("버전 관리 및 게시");
  expect(html).toContain("문구 자동 추출");
  expect(html).toContain("JSX 구조 유지");
  expect(html).toContain('href="/ko/admin"');
  const admin = renderToStaticMarkup(await AdminLocalePage(props("ko")));
  expect(admin).toContain('id="catalog"');
  expect(admin).toContain("번역 관리");
  expect(admin).toContain('href="/ko"');
  const state = (await readCatalog())!;
  delete state.locales.ko;
  await fixture.adapter.compareAndSet(state.editVersion, {
    ...state,
    editVersion: state.editVersion + 1,
  });
  writeFileSync(path, JSON.stringify({ zh: initial.zh }));
  expect(await home("zh")).not.toContain('value="ko"');
  await expect(home()).rejects.toThrow();
  expect(await home("zh")).toContain('<html lang="zh">');
  expect(renderToStaticMarkup(await AdminPage())).toContain("暂无目标语种");
  writeFileSync(
    path,
    JSON.stringify({ zh: initial.zh, ko: { label: "한국어" } }),
  );
  expect(await home()).toContain("버전 관리 및 게시");
  const page = await (
    await projectStore()
  ).catalogPage(new URLSearchParams({ q: source, locale: "ko" }));
  expect(renderToStaticMarkup(<CatalogAdmin initial={page} />)).toContain(
    "버전 관리 및 게시",
  );
  await save("");
  await send({ action: "publish" });
  expect(await home()).toContain("버전별 게시");
  expect((await readCatalog())!.catalog.messages[id].translations).toEqual(
    original,
  );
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
  await translate("自动提取词条", "ja", "自動抽出");
  await translate("自动提取词条", "en", "Automatic extraction");
  await send({ action: "publish" });
  const id = messageId("自动提取词条");
  const { ja, ...others } = (await readCatalog())!.catalog.messages[id]
    .translations;
  expect(ja).toBe("自動抽出");
  await send({
    action: "save",
    id,
    draft: { source: "自动提取词条", meaning: "", locale: "ja", text: "" },
  });
  await send({ action: "publish" });
  expect(
    (await readCatalog())!.catalog.revisions.at(-1)?.translations.ja?.[id],
  ).toBeUndefined();
  expect((await readCatalog())!.catalog.messages[id].translations).toEqual(
    others,
  );
});

it("guards stale writes, merges retries, and rejects removed targets", async () => {
  const source = "国际化演示",
    id = messageId(source);
  const save = (locale: string, text: string): CatalogAction => ({
    action: "save",
    id,
    draft: { source, meaning: "", locale, text },
  });
  const old = (await readCatalog())!.editVersion;
  await send(save("en", "Demo"));
  for (const command of [
    save("en", "Other"),
    save("ja", "デモ"),
    { ...save("ja", "別"), id: messageId("自动提取词条") },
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
  expect(
    (await readCatalog())!.catalog.messages[id].translations,
  ).toMatchObject({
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
  expect((await readCatalog())!.catalog.messages[id].translations.en).toBe(
    "Demo",
  );
});

it("paginates and finds candidates, compares versions and retains drafts", async () => {
  await translate("国际化演示", "en", "Internationalization demo");
  await send({ action: "publish" });
  const get = async (query: string) =>
    (await GET(new Request("http://localhost/api/catalog?" + query))).json();
  const page = await get("page=2&size=10");
  expect(page.paging.total).toBeGreaterThan(20);
  expect(Object.keys(page.messages)).toHaveLength(10);
  const source = "国际化演示！",
    id = messageId(source);
  const base = (await readCatalog())!.catalog.revisions;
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
  const result = (await readCatalog())!.catalog;
  expect(result.revisions.slice(0, base.length)).toEqual(base);
  expect(result.revisions.at(-1)?.translations).toEqual(
    base.at(-1)?.translations,
  );
  expect(result.revisions).toHaveLength(base.length + 2);
  expect(result.messages[id].translations.en).toBe("local draft");
});
