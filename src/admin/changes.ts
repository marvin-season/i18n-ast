import type { CatalogView } from "../i18n/catalog-view.ts";

export function publicationChanges({
  messages,
  revision,
  locales,
}: CatalogView) {
  const published = revision?.translations ?? {};
  const codes = new Set(Object.keys(published));
  const active = Object.entries(messages).filter(
    ([, message]) => !message.archived,
  );
  for (const [, message] of active) {
    for (const code of Object.keys(message.translations)) codes.add(code);
  }
  return [...codes].flatMap((code) => {
    const previous = published[code] ?? {};
    let added = 0,
      changed = 0,
      removed = 0;
    for (const [id, message] of active) {
      const text = message.translations[code];
      if (!text) continue;
      if (!previous[id]) added++;
      else if (previous[id] !== text) changed++;
    }
    for (const id of Object.keys(previous)) {
      if (messages[id]?.archived || !messages[id]?.translations[code])
        removed++;
    }
    const total = added + changed + removed;
    return total
      ? [
          {
            code,
            label: locales[code]?.label ?? code,
            added,
            changed,
            removed,
            total,
          },
        ]
      : [];
  });
}
