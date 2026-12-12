import { catalogPage, candidates } from "./catalog-query.ts";
import { preview } from "../changes.ts";
import { addLocale, readLocales } from "./locales.ts";
import { defaultLocale } from "../config.ts";
import { z } from "zod";
import {
  manageMessage,
  publishCatalog,
  saveMessage,
  type Catalog,
} from "../catalog.ts";
import type { CatalogAction, CatalogView } from "../catalog-view.ts";
import { CatalogConflict, readCatalog, updateCatalog } from "./catalog-db.ts";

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

function view({
  catalog,
  editVersion,
}: ReturnType<typeof readCatalog>): CatalogView {
  return {
    locales: readLocales(),
    messages: catalog.messages,
    revision: catalog.revisions.at(-1),
    editVersion,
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

export function previewPublication(targetVersion?: number) {
  const data = readCatalog();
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

function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (params.has("preview")) {
    try {
      return reply(
        previewPublication(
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
      candidates(params.get("candidates")!, params.get("locale") ?? ""),
    );
  return reply(catalogPage(params));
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
    executeCatalogAction(input?.command, input?.editVersion);
    return reply(catalogPage(new URL(request.url).searchParams));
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

export const catalogHandlers = { GET, POST };

export function executeCatalogAction(
  action: CatalogAction,
  editVersion: number,
) {
  const { command } = commandSchema.parse({ command: action, editVersion });
  function change(catalog: Catalog) {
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
        addLocale(command.draft);
        return catalog;
      }
      if (command.action === "save") {
        const { source, meaning, locale, text } = command.draft;
        if (
          command.id &&
          (!catalog.messages[command.id] ||
            !Object.hasOwn(readLocales(), locale))
        )
          throw new RemovedTarget("词条或语种已移除。");
        if (locale === defaultLocale || !Object.hasOwn(readLocales(), locale))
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

  return updateCatalog(change, editVersion).editVersion;
}
