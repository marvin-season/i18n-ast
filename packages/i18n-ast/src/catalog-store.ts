import { queryPage, suggestions } from "./catalog-query.ts";
import { preview } from "./changes.ts";
import {
  addLocale,
  resolveLocales,
  type LocalePresets,
} from "./catalog-locales.ts";
import { defaultLocale } from "./config.ts";
import { z } from "zod";
import {
  mergeExtraction,
  type ExtractedMessage,
  manageMessage,
  publishCatalog,
  saveMessage,
  type Catalog,
} from "./catalog.ts";
import type { CatalogAction, CatalogView } from "./catalog-view.ts";

import type { LocaleOptions } from "./config.ts";

export type CatalogState = {
  catalog: Catalog;
  locales: LocaleOptions;
  editVersion: number;
  presetCodes?: string[];
};

export interface CatalogAdapter {
  read(): Promise<CatalogState | undefined>;
  /** Atomically insert when expected is undefined, or replace the matching version. Return false on conflict. */
  compareAndSet(
    expected: number | undefined,
    next: CatalogState,
  ): Promise<boolean>;
}

export class CatalogConflict extends Error {
  constructor() {
    super("词库已有更新，请刷新后再试。");
  }
}

const id = z.string().startsWith("m_");
const commandSchema = z.object({
  editVersion: z.number().int().nonnegative(),
  command: z.discriminatedUnion("action", [
    z.object({
      action: z.literal("addLocale"),
      draft: z.object({
        code: z.string(),
        label: z.string(),
        formatLocale: z.string().default(""),
      }),
    }),
    z.object({
      action: z.literal("save"),
      id: id.optional(),
      draft: z.object({
        source: z.string(),
        meaning: z.string(),
        locale: z.string(),
        text: z.string(),
      }),
    }),
    z.object({ action: z.enum(["archive", "restore", "delete"]), id }),
    z.object({
      action: z.literal("release"),
      version: z.number().int().positive(),
    }),
    z.object({ action: z.literal("publish") }),
  ]),
});

function view({ catalog, locales, editVersion }: CatalogState): CatalogView {
  return {
    locales,
    editVersion,
    messages: catalog.messages,
    revision: catalog.revisions.at(-1),
  };
}

function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

class RemovedTarget extends Error {}
class InvalidCatalogChange extends Error {}

function change(
  { catalog, locales }: CatalogState,
  command: CatalogAction,
): Catalog {
  try {
    if (command.action === "release") {
      const target = catalog.revisions.find(
        (r) => r.version === command.version,
      );
      if (!target || command.version === catalog.revisions.length)
        throw new Error("请选择历史版本。");
      return {
        ...catalog,
        revisions: [
          ...catalog.revisions,
          { ...target, version: catalog.revisions.length + 1 },
        ],
      };
    }
    if (command.action === "publish") return publishCatalog(catalog);
    if (command.action === "addLocale") {
      addLocale(locales, command.draft);
      return catalog;
    }
    if (command.action === "save") {
      const { source, meaning, locale, text } = command.draft;
      if (
        command.id &&
        (!catalog.messages[command.id] || !Object.hasOwn(locales, locale))
      )
        throw new RemovedTarget("词条或语种已移除。");
      if (locale === defaultLocale || !Object.hasOwn(locales, locale))
        throw new Error("请选择已配置的目标语种。");
      const previous = command.id ? catalog.messages[command.id] : undefined;
      return saveMessage(catalog, command.id, {
        source,
        meaning,
        translations: { ...previous?.translations, [locale]: text },
        archived: false,
        references: [],
      });
    }
    return manageMessage(catalog, command.id, command.action);
  } catch (error) {
    if (error instanceof RemovedTarget) throw error;
    if (!(error instanceof Error)) throw error;
    throw new InvalidCatalogChange(error.message);
  }
}

export function createCatalogStore(
  adapter: CatalogAdapter,
  presets: LocalePresets,
) {
  const configured = resolveLocales(presets);
  const presetCodes = Object.keys(configured);

  async function readCatalog() {
    return prepare(await adapter.read());
  }

  function prepare(current?: CatalogState): CatalogState {
    if (!current)
      return {
        catalog: { schemaVersion: 2, messages: {}, revisions: [] },
        locales: { ...configured },
        editVersion: 0,
        presetCodes,
      };
    const extra = { ...current.locales };
    for (const code of [...(current.presetCodes ?? []), ...presetCodes])
      delete extra[code];
    return { ...current, locales: { ...configured, ...extra }, presetCodes };
  }

  async function updateCatalog(
    apply: (state: CatalogState) => Catalog,
    expected?: number,
  ) {
    const previous = await adapter.read();
    const version = previous?.editVersion ?? 0;
    if (expected !== undefined && expected !== version)
      throw new CatalogConflict();
    const state = prepare(previous);
    const catalog = apply(state);
    if (
      previous &&
      catalog.revisions === previous.catalog.revisions &&
      JSON.stringify([catalog.messages, state.locales, presetCodes]) ===
        JSON.stringify([
          previous.catalog.messages,
          previous.locales,
          previous.presetCodes,
        ])
    )
      return state;
    const next = {
      ...state,
      catalog,
      editVersion: previous || expected !== undefined ? version + 1 : 0,
    };
    if (!(await adapter.compareAndSet(previous?.editVersion, next)))
      throw new CatalogConflict();
    return next;
  }

  async function read() {
    return view(await readCatalog());
  }
  async function catalogPage(params?: URLSearchParams) {
    return queryPage(await read(), params);
  }
  async function previewPublication(targetVersion?: number) {
    const data = await readCatalog();
    const current = view(data);
    const target = data.catalog.revisions.find(
      (r) => r.version === targetVersion,
    );
    if (targetVersion !== undefined && !target)
      throw new RangeError("历史版本不存在。");
    return {
      version: current.revision?.version ?? 0,
      editVersion: data.editVersion,
      rows: preview(current, target),
      target: target?.version,
    };
  }

  async function executeCatalogAction(
    action: CatalogAction,
    editVersion: number,
  ) {
    const { command } = commandSchema.parse({ command: action, editVersion });
    return updateCatalog((state) => change(state, command), editVersion);
  }

  async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    if (params.has("preview")) {
      try {
        return reply(
          await previewPublication(
            params.has("target") ? Number(params.get("target")) : undefined,
          ),
        );
      } catch (error) {
        if (error instanceof RangeError)
          return reply({ error: error.message }, 404);
        throw error;
      }
    }
    if (params.has("candidates"))
      return reply(
        suggestions(
          await read(),
          params.get("candidates")!,
          params.get("locale") ?? "",
        ),
      );
    return reply(await catalogPage(params));
  }

  async function POST(request: Request) {
    if (
      !request.headers
        .get("Content-Type")
        ?.toLowerCase()
        .startsWith("application/json")
    ) {
      return reply({ error: "请求须使用 JSON。" }, 415);
    }
    const input = await request.json().catch(() => null);
    try {
      const next = await executeCatalogAction(
        input?.command,
        input?.editVersion,
      );
      return reply(queryPage(view(next), new URL(request.url).searchParams));
    } catch (error) {
      if (error instanceof z.ZodError)
        return reply({ error: "词库操作参数无效。" }, 400);
      if (error instanceof RemovedTarget)
        return reply({ error: error.message }, 410);
      if (error instanceof CatalogConflict)
        return reply({ error: error.message }, 409);
      if (error instanceof InvalidCatalogChange)
        return reply({ error: error.message }, 422);
      throw error;
    }
  }

  return {
    read,
    readCatalog,
    catalogPage,
    previewPublication,
    executeCatalogAction,
    catalogHandlers: { GET, POST },
    sync: (sources: Map<string, ExtractedMessage>) =>
      updateCatalog(({ catalog }) => mergeExtraction(catalog, sources)),
    updateCatalog: (apply: (catalog: Catalog) => Catalog, expected?: number) =>
      updateCatalog(({ catalog }) => apply(catalog), expected),
  };
}
