import { randomUUID } from "node:crypto";
import { readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import {
  mergeExtraction,
  parseCatalog,
  serializeCatalog,
} from "../src/i18n/catalog.ts";
import { catalogPath } from "./catalog-file.ts";
import { scanSources } from "./extract.ts";

function sync() {
  const root = process.cwd();
  const { messages, diagnostics } = scanSources(root);
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));

  const path = catalogPath(root);
  const existing = readFileSync(path, "utf8");
  const updated = serializeCatalog(
    mergeExtraction(parseCatalog(existing), messages),
  );
  if (updated === existing) {
    console.log(`词库已同步，共 ${messages.size} 条源码词条。`);
    return;
  }

  const temporary = `${path}.${randomUUID()}.tmp`;
  writeFileSync(temporary, updated, { flag: "wx" });
  try {
    if (readFileSync(path, "utf8") !== existing)
      throw new Error("词库刚被更新，请重新同步。");
    renameSync(temporary, path);
  } catch (error) {
    unlinkSync(temporary);
    throw error;
  }
  console.log(`已同步 ${messages.size} 条源码词条。`);
}

try {
  sync();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
