import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseCatalog } from "../src/i18n/catalog.ts";

export function catalogPath(root: string) {
  return resolve(root, process.env.I18N_CATALOG || "catalog/messages.json");
}

export function readCatalog(root: string) {
  return parseCatalog(readFileSync(catalogPath(root), "utf8"));
}
