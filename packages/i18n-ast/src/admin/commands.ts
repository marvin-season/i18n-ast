import { z } from "zod";
import {
  manageMessage,
  publishCatalog,
  saveMessage,
  type Catalog,
} from "../catalog/index.ts";
import { defaultLocale, type LocaleOptions } from "../core/config.ts";
import type { CatalogAction } from "./types.ts";

const id = z.string().startsWith("m_");
export const commandSchema = z.object({
  editVersion: z.number().int().nonnegative(),
  command: z.discriminatedUnion("action", [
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

export class RemovedTarget extends Error {}
export class InvalidCatalogChange extends Error {}

export function change(
  catalog: Catalog,
  locales: LocaleOptions,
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
