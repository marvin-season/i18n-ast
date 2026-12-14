import { resolve } from "node:path";
import type { I18nConfig } from "@marvin-season/i18n-ast/server";
import locales from "./catalog/locales.json" with { type: "json" };
import { catalogSqlite } from "./scripts/catalog-sqlite.ts";

export default {
  sourceLocale: "zh",
  locales,
  adapter: catalogSqlite(
    resolve("data/catalog.sqlite"),
    resolve("catalog.json"),
  ),
} satisfies I18nConfig;
