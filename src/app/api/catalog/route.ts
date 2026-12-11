import { z } from "zod";
import {
  manageMessage,
  publishCatalog,
  saveMessage,
  type Catalog,
} from "../../../i18n/catalog.ts";
import type { CatalogView } from "../../../i18n/catalog-view.ts";
import {
  CatalogConflict,
  readCatalog,
  updateCatalog,
} from "../../../server/catalog-db.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const id = z.string().startsWith("m_");
const commandSchema = z.object({
  editVersion: z.number().int().nonnegative(),
  command: z.discriminatedUnion("action", [
    z.object({
      action: z.literal("save"),
      id: id.optional(),
      draft: z.object({
        source: z.string(),
        meaning: z.string(),
        en: z.string(),
      }),
    }),
    z.object({ action: z.enum(["archive", "restore", "delete"]), id }),
    z.object({ action: z.literal("publish") }),
  ]),
});

function view({
  catalog,
  editVersion,
}: ReturnType<typeof readCatalog>): CatalogView {
  return {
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

class InvalidCatalogChange extends Error {}

export function GET() {
  return reply(view(readCatalog()));
}

export async function POST(request: Request) {
  if (
    !request.headers
      .get("Content-Type")
      ?.toLowerCase()
      .startsWith("application/json")
  ) {
    return reply({ error: "请求须使用 JSON。" }, 415);
  }
  const input = commandSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply({ error: "词库操作参数无效。" }, 400);
  const { command, editVersion } = input.data;

  function change(catalog: Catalog) {
    try {
      if (command.action === "publish") return publishCatalog(catalog);
      if (command.action === "save") {
        return saveMessage(catalog, command.id, {
          ...command.draft,
          archived: false,
          references: [],
        });
      }
      return manageMessage(catalog, command.id, command.action);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      throw new InvalidCatalogChange(error.message);
    }
  }

  try {
    return reply(view(updateCatalog(change, editVersion)));
  } catch (error) {
    if (error instanceof CatalogConflict)
      return reply({ error: error.message }, 409);
    if (error instanceof InvalidCatalogChange)
      return reply({ error: error.message }, 422);
    throw error;
  }
}
