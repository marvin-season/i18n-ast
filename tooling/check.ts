import { inspectCatalog } from "../src/server/catalog-db.ts";
import { scanSources, pendingChanges } from "i18n-ast/extract";

try {
  const { messages, diagnostics } = scanSources(process.cwd());
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));
  const changes = pendingChanges(inspectCatalog(), messages);
  if (changes.length)
    throw new Error(changes.join("\n") + "\n请执行 pnpm i18n:sync。");
  console.log("源码引用已同步。");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
