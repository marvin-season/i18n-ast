import { messageId } from "@marvin-season/i18n-ast/core";
import {
  createCatalogStore,
  type CatalogState,
} from "@marvin-season/i18n-ast/admin";
import { publishCatalog } from "@marvin-season/i18n-ast/catalog";

async function measure(read: () => unknown) {
  const bytes = Buffer.byteLength(JSON.stringify(await read()));
  const samples = [];
  for (let i = 0; i < 15; i++) {
    const start = performance.now();
    await read();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return { bytes, medianMs: samples[7].toFixed(2) };
}
const locales = {
  zh: { label: "中文", formatLocale: "zh" },
  en: { label: "English", formatLocale: "en" },
};
const state: CatalogState = {
  locales,
  editVersion: 0,
  catalog: { schemaVersion: 2, messages: {}, revisions: [] },
};
for (let i = 1; i <= 2000; i++) {
  const source = "示例词条 " + i;
  state.catalog.messages[messageId(source)] = {
    source,
    meaning: "",
    archived: false,
    translations: { en: "Example " + i },
    references: [{ file: "client.tsx", line: i, column: 1 }],
  };
}
state.catalog = publishCatalog(state.catalog);
const store = createCatalogStore(
  {
    async read() {
      return state;
    },
    async compareAndSet() {
      throw new Error("read only");
    },
  },
  locales,
);
console.log({
  page: await measure(store.catalogPage),
  full: await measure(store.read),
});
