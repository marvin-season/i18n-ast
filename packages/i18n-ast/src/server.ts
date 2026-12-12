import { latestRevision } from "./server/catalog-db.ts";
import { readLocales } from "./server/locales.ts";
import type { resourcesFor } from "./resources.ts";
import { defaultLocale } from "./config.ts";

export {
  CatalogConflict,
  readCatalog,
  latestRevision,
  updateCatalog,
  queryCatalog,
} from "./server/catalog-db.ts";
export { readLocales } from "./server/locales.ts";
export { catalogPage, candidates } from "./server/catalog-query.ts";
export {
  catalogHandlers,
  executeCatalogAction,
  previewPublication,
} from "./server/handlers.ts";
export type { CatalogAction, CatalogView, Candidate } from "./catalog-view.ts";

export function getTranslations(
  resources?: ReturnType<typeof resourcesFor>,
  locales = readLocales(),
) {
  const published = resources?.pinned ? undefined : latestRevision();
  const tables = resources?.pinned
    ? resources.messages
    : published?.translations;
  return {
    locales,
    revision: resources?.pinned
      ? resources.revision
      : (published?.version ?? 0),
    messages: Object.fromEntries(
      Object.keys(locales).map((code) => [
        code,
        (code === defaultLocale ? resources?.messages[code] : tables?.[code]) ??
          {},
      ]),
    ),
  };
}
