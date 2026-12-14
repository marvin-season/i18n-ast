import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createCatalogStore,
  type CatalogState,
} from "@marvin-season/i18n-ast/admin";
import {
  parseCatalog,
  saveMessage,
  serializeCatalog,
  publishCatalog,
} from "@marvin-season/i18n-ast/catalog";
import { messagesFromCatalog } from "@marvin-season/i18n-ast/resources";
import { messageId } from "@marvin-season/i18n-ast";
import { scanSources } from "@marvin-season/i18n-ast/extract";
import HomePage from "../src/components/home/HomePage.tsx";
import CatalogPage from "../src/components/admin/CatalogPage.tsx";
import { SiteProvider } from "../src/lib/site/provider.tsx";
import data from "../catalog.json";
import locales from "../catalog/locales.json";

const catalog = parseCatalog(JSON.stringify(data));
const id = messageId("词库管理");

it("renders the scanned catalog in the landing page, editor and JSX preview", () => {
  const { messages, diagnostics } = scanSources(process.cwd());
  expect(diagnostics).toEqual([]);
  expect(Object.keys(catalog.messages).sort()).toEqual(
    [...messages.keys()].sort(),
  );
  const tables = messagesFromCatalog(catalog, locales);
  for (const locale of Object.keys(locales)) {
    const html = renderToStaticMarkup(
      <SiteProvider locale={locale}>
        <HomePage />
        <CatalogPage />
      </SiteProvider>,
    );
    expect(html).toContain('href="/' + locale + '/admin/"');
    expect(html).toContain(tables[locale][id] ?? "词库管理");
    const globe = html.split('id="languages"')[1]?.split("</nav>")[0];
    expect(globe).toContain('lang="' + locale + '" aria-current="page"');
    for (const [code, option] of Object.entries(locales)) {
      expect(globe).toContain(option.label);
      if (code !== locale) expect(globe).toContain('href="/' + code + '/"');
    }
    if (locale === "en") {
      expect(html).toContain("in your words");
      expect(html).toMatch(
        /You have .*<strong[^>]*>3<\/strong>.* unread messages/,
      );
      expect(html).toContain("Export JSON");
    }
  }
});

it("renders edited JSON directly and restricts languages to configuration", () => {
  const original = catalog.messages[id];
  const edited = saveMessage(catalog, id, {
    ...original,
    translations: { en: "Strings", de: "Texte" },
  });
  const table = messagesFromCatalog(parseCatalog(serializeCatalog(edited)), {
    zh: locales.zh,
    en: locales.en,
  });
  expect(table.en[id]).toBe("Strings");
  expect(table.de).toBeUndefined();
  expect(edited.revisions).toEqual([]);
});

it("ignores removed languages in previews and rejects stale or unconfigured edits", async () => {
  let state: CatalogState = {
    catalog: publishCatalog(catalog),
    editVersion: 1,
  };
  const store = createCatalogStore(
    {
      async read() {
        return state;
      },
      async compareAndSet(expected, next) {
        if (state.editVersion !== expected) return false;
        state = next;
        return true;
      },
    },
    { zh: locales.zh, en: locales.en },
  );
  expect(
    (await store.previewPublication()).rows.map((row) => row.code),
  ).toEqual(["en"]);
  const save = (locale: string) =>
    store.executeCatalogAction(
      {
        action: "save",
        id,
        draft: { locale, source: "词库管理", meaning: "", text: "Strings" },
      },
      1,
    );
  await expect(save("ja")).rejects.toThrow();
  await save("en");
  await expect(save("en")).rejects.toThrow();
  expect(state.catalog.messages[id].translations.ja).toBe(
    catalog.messages[id].translations.ja,
  );
});
