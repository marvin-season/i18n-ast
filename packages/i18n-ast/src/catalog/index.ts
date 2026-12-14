import { z } from "zod";
import {
  messageId,
  validateTranslation,
  type TranslationTable,
} from "../core/message.ts";

const referenceSchema = z.strictObject({
  file: z.string().min(1),
  line: z.number().int().positive(),
  column: z.number().int().positive(),
});
const localeKey = z
  .string()
  .regex(/^[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*$/)
  .refine((key) => key !== "zh");
const textSchema = z.string().refine((value) => Boolean(value.trim()));
const messageSchema = z.strictObject({
  source: z.string().refine((value) => Boolean(value.trim())),
  meaning: z.string(),
  translations: z.record(localeKey, textSchema),
  references: z.array(referenceSchema),
  archived: z.boolean(),
});
const messageKey = z.string().startsWith("m_");
const revisionSchema = z.strictObject({
  version: z.number().int().positive(),
  translations: z.record(localeKey, z.record(messageKey, textSchema)),
});
const catalogSchema = z.strictObject({
  schemaVersion: z.literal(2),
  messages: z.record(messageKey, messageSchema),
  revisions: z.array(revisionSchema),
});

export type Catalog = z.infer<typeof catalogSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Reference = z.infer<typeof referenceSchema>;
export type ExtractedMessage = Pick<
  Message,
  "source" | "meaning" | "references"
>;

export function parseCatalog(text: string): Catalog {
  const catalog = catalogSchema.parse(JSON.parse(text));
  for (const [id, message] of Object.entries(catalog.messages)) {
    if (id !== messageId(message.source, message.meaning)) {
      throw new Error("词条 ID 与原文或语义不匹配：" + message.source);
    }
    if (message.archived && message.references.length) {
      throw new Error("已归档词条仍有源码引用：" + message.source);
    }
    for (const translation of Object.values(message.translations))
      validateTranslation(message.source, translation);
  }
  for (const [index, revision] of catalog.revisions.entries()) {
    if (revision.version !== index + 1)
      throw new Error("词库发布版本顺序无效。");
    for (const table of Object.values(revision.translations))
      for (const [id, text] of Object.entries(table)) {
        const identity: unknown = JSON.parse(decodeURIComponent(id.slice(2)));
        const [source, meaning] = z
          .tuple([z.string().min(1), z.string()])
          .parse(identity);
        if (id !== messageId(source, meaning))
          throw new Error("已发布词条 ID 无效。");
        validateTranslation(source, text);
      }
  }
  return catalog;
}

export function serializeCatalog(catalog: Catalog) {
  return JSON.stringify(catalog, null, 2) + "\n";
}

export function saveMessage(
  catalog: Catalog,
  previousId: string | undefined,
  draft: Message,
): Catalog {
  const existing = previousId ? catalog.messages[previousId] : undefined;
  if (previousId && !existing) throw new Error("词条已不存在。");
  const source = existing?.references.length ? existing.source : draft.source;
  const meaning = existing?.references.length
    ? existing.meaning
    : draft.meaning.trim();
  if (!source.trim()) throw new Error("请输入原文。");

  const id = messageId(source, meaning);
  if (id !== previousId && catalog.messages[id])
    throw new Error("该原文和语义已存在。");
  const translations: Record<string, string> = {};
  for (const [code, text] of Object.entries(draft.translations)) {
    if (
      !text.trim() ||
      (id !== previousId && text === existing?.translations[code])
    )
      continue;
    validateTranslation(source, text);
    translations[code] = text;
  }

  const messages = { ...catalog.messages };
  if (previousId && previousId !== id) delete messages[previousId];
  messages[id] = {
    source,
    meaning,
    translations,
    references: existing?.references ?? [],
    archived: existing?.archived ?? false,
  };
  return { ...catalog, messages };
}

export function manageMessage(
  catalog: Catalog,
  id: string,
  action: "archive" | "restore" | "delete",
): Catalog {
  const message = catalog.messages[id];
  if (!message || message.references.length)
    throw new Error("先移除词条的源码引用。");

  const messages = { ...catalog.messages };
  if (action === "delete") delete messages[id];
  else messages[id] = { ...message, archived: action === "archive" };
  return { ...catalog, messages };
}

export function mergeExtraction(
  catalog: Catalog,
  extracted: Map<string, ExtractedMessage>,
): Catalog {
  const messages: Record<string, Message> = {};
  for (const [id, message] of Object.entries(catalog.messages)) {
    messages[id] = {
      ...message,
      references: [],
      archived: message.archived || message.references.length > 0,
    };
  }
  for (const [id, message] of extracted) {
    messages[id] = {
      source: message.source,
      meaning: message.meaning,
      translations: messages[id]?.translations ?? {},
      references: message.references,
      archived: false,
    };
  }
  return { ...catalog, messages };
}

export function publishCatalog(catalog: Catalog): Catalog {
  const translations: Record<string, TranslationTable> = {};
  for (const [id, message] of Object.entries(catalog.messages)) {
    if (message.archived) continue;
    for (const [code, text] of Object.entries(message.translations)) {
      validateTranslation(message.source, text);
      (translations[code] ??= {})[id] = text;
    }
  }
  const previous = catalog.revisions.at(-1)?.translations ?? {};
  if (
    Object.keys(previous).length === Object.keys(translations).length &&
    Object.entries(translations).every(([code, table]) => {
      const old = previous[code];
      return (
        old &&
        Object.keys(old).length === Object.keys(table).length &&
        Object.entries(table).every(([id, text]) => old[id] === text)
      );
    })
  )
    return catalog;
  const revision = { version: catalog.revisions.length + 1, translations };
  return { ...catalog, revisions: [...catalog.revisions, revision] };
}
