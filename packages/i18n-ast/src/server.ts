import { createCatalogStore } from "./catalog-store.ts";
import { loadProject } from "./project.ts";
import type { resourcesFor } from "./resources.ts";
import { defaultLocale } from "./config.ts";
import type { CatalogView } from "./catalog-view.ts";

export * from "./catalog-store.ts";
export type { CatalogAction, CatalogView, Candidate } from "./catalog-view.ts";

export async function projectStore() {
  const config = await loadProject();
  if (!config?.adapter)
    throw new Error("请在 i18n.config.ts 中配置词库 adapter。");
  return createCatalogStore(config.adapter, config.locales);
}

export const catalogHandlers = {
  GET: async (request: Request) =>
    (await projectStore()).catalogHandlers.GET(request),
  POST: async (request: Request) =>
    (await projectStore()).catalogHandlers.POST(request),
};

export function getTranslations(
  { locales, revision: published }: Pick<CatalogView, "locales" | "revision">,
  resources?: ReturnType<typeof resourcesFor>,
) {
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
