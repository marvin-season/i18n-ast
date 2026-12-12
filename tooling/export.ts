import { readLocales } from "../src/server/locales.ts";
import { resourcesFor } from "i18n-ast/resources";
import { randomUUID } from "node:crypto";
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readCatalog } from "../src/server/catalog-db.ts";
import { scanSources } from "i18n-ast/extract";

try {
  const root = process.cwd();
  const requested = process.env.I18N_REVISION;
  const { catalog } = readCatalog();
  const { messages, diagnostics } = scanSources(root);
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));
  const resources = resourcesFor(catalog, messages, requested, readLocales());
  const directory = join(root, "src/i18n/generated");
  mkdirSync(directory, { recursive: true });
  const temporary = join(directory, `messages.${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, JSON.stringify(resources, null, 2) + "\n", {
      flag: "wx",
    });
    renameSync(temporary, join(directory, "messages.json"));
  } finally {
    rmSync(temporary, { force: true });
  }
  console.log(
    `[i18n] 已导出词库 v${resources.revision}，共 ${messages.size} 条源码词条。`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
