import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { messageId } from "@marvin-season/i18n-ast/core";
import { openCatalog } from "../src/static/catalog.ts";
import locales from "../catalog/locales.json";

const source = "首页";
const id = messageId(source, "");
const sources = new Map([
  [
    id,
    {
      source,
      meaning: "",
      references: [{ file: "src/App.tsx", line: 1, column: 1 }],
    },
  ],
]);
const save = (text: string) => ({
  action: "save",
  id,
  draft: { source, meaning: "", text, locale: "en" },
});
const post = (editVersion: number, command: unknown) => ({
  method: "POST",
  body: JSON.stringify({ editVersion, command }),
});

test("drafts, publication, history and source updates survive reopening", async () => {
  const store = await openCatalog("persistence", sources, locales);
  const { request } = store;
  expect((await request("/", post(0, save("Home")))).ok).toBe(true);
  expect((await store.read()).revision).toBeUndefined();
  expect(
    (await (await request("/?filter=pending&q=home")).json()).paging.ids,
  ).toEqual([id]);
  expect((await (await request("/?preview")).json()).rows[0].added).toBe(1);
  await request("/", post(1, { action: "publish" }));
  await request("/", post(2, save("Start")));
  await request("/", post(3, { action: "publish" }));
  await request("/", post(4, { action: "release", version: 1 }));
  await request(
    "/",
    post(5, { action: "addLocale", draft: { code: "de", label: "Deutsch" } }),
  );
  store.close();
  const reopened = await openCatalog("persistence", new Map(), locales);
  const view = await reopened.read();
  expect(view.messages[id].archived).toBe(true);
  expect(view.messages[id].translations.en).toBe("Start");
  expect(view.revision).toEqual({
    version: 3,
    translations: { en: { [id]: "Home" } },
  });
  expect(view.locales.de.label).toBe("Deutsch");
  reopened.close();
});
test("concurrent writes reject stale versions", async () => {
  const a = await openCatalog("race", sources, locales);
  const b = await openCatalog("race", sources, locales);
  const results = await Promise.all([
    a.request("/", post(0, save("Home"))),
    b.request("/", post(0, save("Start"))),
  ]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  a.close();
  b.close();
});
