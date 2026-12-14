import { z } from "zod";
import { CatalogConflict, type CatalogState } from "./adapter.ts";
import { InvalidCatalogChange, RemovedTarget } from "./commands.ts";
import { queryPage, suggestions } from "./query.ts";
import type { CatalogAction, CatalogEntry, CatalogView } from "./types.ts";
import type { Preview } from "./changes.ts";

function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function createHandlers({
  read,
  getEntry,
  previewPublication,
  executeCatalogAction,
  view,
}: {
  read(): Promise<CatalogView>;
  getEntry(id: string): Promise<CatalogEntry | undefined>;
  previewPublication(version?: number): Promise<Preview>;
  executeCatalogAction(
    command: CatalogAction,
    editVersion: number,
  ): Promise<CatalogState>;
  view(state: CatalogState): CatalogView;
}) {
  async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    if (params.has("id")) {
      const entry = await getEntry(params.get("id")!);
      return entry ? reply(entry) : reply({ error: "词条不存在。" }, 404);
    }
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
    return reply(queryPage(await read(), params));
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

  return { GET, POST };
}
