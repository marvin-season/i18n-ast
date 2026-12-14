import { resolve } from "node:path";
import type { I18nConfig } from "@marvin-season/i18n-ast/server";
import locales from "./catalog/locales.json" with { type: "json" };
import { catalogFile } from "./scripts/catalog-file.ts";

export default {
  sourceLocale: "zh",
  locales,
  adapter: catalogFile(resolve("catalog.json")),
} satisfies I18nConfig;
