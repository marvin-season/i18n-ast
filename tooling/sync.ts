import { mergeExtraction } from "i18n-ast/catalog";
import { updateCatalog } from "../src/server/catalog-db.ts";
import { scanSources } from "i18n-ast/extract";

try {
  const { messages, diagnostics } = scanSources(process.cwd());
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));
  updateCatalog((catalog) => mergeExtraction(catalog, messages));
  console.log(`已同步 ${messages.size} 条源码词条至 SQLite。`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
