import { publicationChanges } from "./changes.ts";
import type { CatalogPage, CatalogView } from "./types.ts";

export function queryPage(
  view: CatalogView,
  params = new URLSearchParams(),
): CatalogPage {
  const targets = Object.keys(view.locales).filter((code) => code !== "zh");
  const selected = params.get("locale") ?? "";
  const locale = targets.includes(selected) ? selected : (targets[0] ?? "");
  const filter = params.get("filter");
  const query = params.get("q")?.trim().toLowerCase();
  const entries = Object.entries(view.messages);
  const active = entries.filter(([, m]) => !m.archived && m.references.length);
  const matches = entries.filter(([id, m]) => {
    const text = m.translations[locale];
    if (m.archived !== (filter === "archived")) return false;
    if (
      filter === "pending" &&
      text === view.revision?.translations[locale]?.[id]
    )
      return false;
    if ((filter === "missing" && text) || (filter === "translated" && !text))
      return false;
    return (
      !query ||
      [m.source, m.meaning, text, ...m.references.map((r) => r.file)].some(
        (value) => value?.toLowerCase().includes(query),
      )
    );
  });
  const size = [10, 20, 50].find((n) => String(n) === params.get("size")) ?? 20;
  const page = Math.max(
    1,
    Math.min(
      Math.ceil(matches.length / size),
      Math.floor(Number(params.get("page"))) || 1,
    ),
  );
  const ids = matches.slice((page - 1) * size, page * size).map(([id]) => id);
  const editing = params.get("editing");
  const keys =
    editing && Object.hasOwn(view.messages, editing) ? [...ids, editing] : ids;
  function select<T>(table: Record<string, T>) {
    return Object.fromEntries(
      keys
        .filter((key) => Object.hasOwn(table, key))
        .map((key) => [key, table[key]]),
    );
  }
  const revision = view.revision;
  return {
    ...view,
    messages: select(view.messages),
    revision: revision && {
      version: revision.version,
      translations: Object.fromEntries(
        Object.entries(revision.translations).map(([code, table]) => [
          code,
          select(table),
        ]),
      ),
    },
    paging: {
      locale,
      page,
      total: matches.length,
      active: active.length,
      filled: active.filter(([, m]) => m.translations[locale]).length,
      pending: publicationChanges(view).reduce(
        (sum, row) => sum + row.total,
        0,
      ),
      ids,
    },
  };
}

function similarity(a: string, b: string) {
  const normalize = (value: string) =>
    Array.from(value.toLowerCase().replace(/[\p{P}\s]/gu, ""));
  const left = normalize(a),
    right = normalize(b);
  if (a === b) return 1;
  const chars = new Map<string, number>();
  for (const c of left) chars.set(c, (chars.get(c) ?? 0) + 1);
  let common = 0;
  for (const c of right) {
    const n = chars.get(c) ?? 0;
    if (n) {
      common++;
      chars.set(c, n - 1);
    }
  }
  return (2 * common) / (left.length + right.length || 1);
}

export function suggestions(
  { messages, locales }: CatalogView,
  id: string,
  locale: string,
) {
  if (locale === "zh" || !Object.hasOwn(locales, locale)) return [];
  const current = messages[id];
  if (!current) return [];
  return Object.entries(messages)
    .filter(([key, m]) => key !== id && m.translations[locale])
    .map(([key, m]) => ({
      id: key,
      source: m.source,
      meaning: m.meaning,
      archived: m.archived,
      text: m.translations[locale],
      score: similarity(current.source, m.source),
    }))
    .filter((row) => row.score >= 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}
