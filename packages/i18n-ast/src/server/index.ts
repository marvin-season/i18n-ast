import { createCatalogStore } from "../admin/store.ts";
import { loadProject } from "./project.ts";
import type { resourcesFor } from "../catalog/resources.ts";
import { defaultLocale } from "../core/config.ts";
import type { CatalogView } from "../admin/types.ts";

export * from "../admin/adapter.ts";
export * from "../admin/store.ts";
export type * from "../admin/types.ts";

async function configuredStore() {
  const config = await loadProject();
  if (config?.adapter)
    return createCatalogStore(config.adapter, config.locales);
}

export async function projectStore() {
  const store = await configuredStore();
  if (!store) throw new Error("请在 i18n.config.ts 中配置词库 adapter。");
  return store;
}

function handler(method: "GET" | "POST") {
  return async (request: Request) => {
    const store = await configuredStore();
    if (!store)
      return Response.json({ error: "未启用持久化词库。" }, { status: 404 });
    return store.catalogHandlers[method](request);
  };
}

export const catalogHandlers = { GET: handler("GET"), POST: handler("POST") };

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
