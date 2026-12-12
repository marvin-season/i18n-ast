import type { Catalog, ExtractedMessage } from "./catalog.ts";
import type { TranslationTable } from "./message.ts";

export function resourcesFor(
  catalog: Catalog,
  messages: Map<string, ExtractedMessage>,
  requested?: string,
  locales?: Record<string, { label: string }>,
) {
  const snapshot =
    requested === undefined
      ? catalog.revisions.at(-1)
      : catalog.revisions.find((r) => String(r.version) === requested);
  if (requested !== undefined && requested !== "0" && !snapshot)
    throw new Error(`词库版本 ${requested} 不存在。`);
  const resources: Record<string, TranslationTable> = {};
  for (const code of Object.keys(
    locales ?? { zh: {}, ...snapshot?.translations },
  )) {
    const table: TranslationTable = {};
    for (const [id, message] of messages) {
      const text =
        code === "zh" ? message.source : snapshot?.translations[code]?.[id];
      if (text) table[id] = text;
      else
        console.warn(
          `[i18n] 缺少 ${locales?.[code]?.label ?? code} 译文：${message.source} (${message.references[0].file}:${message.references[0].line})`,
        );
    }
    resources[code] = table;
  }
  return {
    revision: snapshot?.version ?? 0,
    pinned: requested !== undefined,
    messages: resources,
  };
}
