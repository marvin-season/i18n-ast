import type { CatalogView } from "../i18n/catalog-view.ts";

type Detail = {
  id: string;
  source: string;
  meaning: string;
  before?: string;
  after?: string;
  references: CatalogView["messages"][string]["references"];
  reason: "新增" | "修改" | "首次缺译" | "清空" | "归档" | "删除" | "移除";
};

export function preview(
  { messages, revision, locales }: CatalogView,
  target?: CatalogView["revision"],
) {
  const published = revision?.translations ?? {};
  const codes = new Set([
    ...Object.keys(published),
    ...Object.keys(locales).filter((code) => code !== "zh"),
    ...Object.keys(target?.translations ?? {}),
  ]);
  if (!target)
    for (const message of Object.values(messages))
      for (const code of Object.keys(message.translations)) codes.add(code);
  return [...codes].map((code) => {
    const previous = published[code] ?? {};
    const details: Detail[] = [];
    let added = 0,
      changed = 0,
      removed = 0,
      missing = 0;
    const ids = new Set([
      ...Object.keys(previous),
      ...Object.keys(target ? (target.translations[code] ?? {}) : messages),
    ]);
    for (const id of ids) {
      const message = messages[id];
      const before = previous[id];
      const after = target
        ? target.translations[code]?.[id]
        : message?.archived
          ? undefined
          : message?.translations[code];
      let reason: Detail["reason"];
      if (!after && !target && !message?.archived && message?.references.length)
        missing++;
      if (before === after) {
        if (target || after || message?.archived || !message?.references.length)
          continue;
        reason = "首次缺译";
      } else if (!after) {
        removed++;
        reason = target
          ? "移除"
          : !message
            ? "删除"
            : message.archived
              ? "归档"
              : "清空";
      } else if (!before) {
        added++;
        reason = "新增";
      } else {
        changed++;
        reason = "修改";
      }
      const [source, meaning] = message
        ? [message.source, message.meaning]
        : id.startsWith("m_")
          ? JSON.parse(decodeURIComponent(id.slice(2)))
          : [id, ""];
      details.push({
        id,
        source,
        meaning,
        before,
        after,
        references: message?.references ?? [],
        reason,
      });
    }
    return {
      code,
      label: locales[code]?.label ?? code,
      added,
      changed,
      removed,
      missing,
      total: added + changed + removed,
      details,
    };
  });
}

export function publicationChanges(view: CatalogView) {
  return preview(view)
    .filter((row) => row.total)
    .map(({ code, label, added, changed, removed, total }) => ({
      code,
      label,
      added,
      changed,
      removed,
      total,
    }));
}
export type Preview = {
  rows: ReturnType<typeof preview>;
  version: number;
  editVersion: number;
  target?: number;
};
