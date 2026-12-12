import { readLocales } from "./locales.ts";
import { queryCatalog, editVersion, revisionAt } from "./catalog-db.ts";
import type { CatalogView, Candidate } from "../i18n/catalog-view.ts";
import type { Reference } from "i18n-ast/catalog";

export function catalogPage(params = new URLSearchParams()): CatalogView {
  const locales = readLocales();
  const targets = Object.keys(locales).filter((code) => code !== "zh");
  const selected = params.get("locale") ?? "";
  const locale = targets.includes(selected) ? selected : (targets[0] ?? "");
  const size = [10, 20, 50].find((n) => String(n) === params.get("size")) ?? 20;
  const filter = params.get("filter");
  const query = params.get("q")?.trim().toLowerCase() ?? "";
  return queryCatalog((db) => {
    const version = Number(
      db.prepare("SELECT max(version) v FROM revisions").get()?.v ?? 0,
    );
    const conditions = ["m.archived = " + (filter === "archived" ? 1 : 0)];
    if (filter === "missing") conditions.push("t.text IS NULL");
    if (filter === "translated") conditions.push("t.text IS NOT NULL");
    if (filter === "pending") conditions.push("t.text IS NOT p.text");
    const args: (number | string)[] = [locale, version, locale];
    if (query) {
      db.function("fold", (value) => String(value ?? "").toLowerCase());
      conditions.push(
        `(instr(fold(m.source),?) OR instr(fold(m.meaning),?) OR instr(fold(t.text),?) OR EXISTS(SELECT 1 FROM source_references r WHERE r.message_id=m.id AND instr(fold(r.file),?)))`,
      );
      args.push(query, query, query, query);
    }
    const from = ` FROM messages m LEFT JOIN translations t ON t.message_id=m.id AND t.locale=?
     LEFT JOIN revision_translations p ON p.version=? AND p.message_id=m.id AND p.locale=?
     WHERE ${conditions.join(" AND ")}`;
    const total = Number(
      db.prepare("SELECT count(*) n" + from).get(...args)?.n,
    );
    const page = Math.max(
      1,
      Math.min(
        Math.ceil(total / size),
        Math.floor(Number(params.get("page"))) || 1,
      ),
    );
    const ids = db
      .prepare("SELECT m.id" + from + " ORDER BY m.rowid LIMIT ? OFFSET ?")
      .all(...args, size, (page - 1) * size)
      .map((row) => String(row.id));
    const editing = params.get("editing");
    const keys = JSON.stringify(editing ? [...ids, editing] : ids);
    const messages: CatalogView["messages"] = {};
    for (const row of db
      .prepare(
        "SELECT * FROM messages WHERE id IN (SELECT value FROM json_each(?)) ORDER BY rowid",
      )
      .all(keys)) {
      messages[String(row.id)] = {
        source: String(row.source),
        meaning: String(row.meaning),
        archived: !!row.archived,
        translations: {},
        references: [],
      };
    }
    for (const row of db
      .prepare(
        "SELECT * FROM translations WHERE message_id IN (SELECT value FROM json_each(?))",
      )
      .all(keys))
      messages[String(row.message_id)].translations[String(row.locale)] =
        String(row.text);
    for (const { message_id, ...ref } of db
      .prepare(
        "SELECT * FROM source_references WHERE message_id IN (SELECT value FROM json_each(?)) ORDER BY rowid",
      )
      .all(keys) as unknown as (Reference & { message_id: string })[])
      messages[message_id].references.push(ref);
    const coverage = db
      .prepare(
        `SELECT count(*) active,count(t.text) filled FROM messages m LEFT JOIN translations t ON t.message_id=m.id AND t.locale=?
      WHERE m.archived=0 AND EXISTS(SELECT 1 FROM source_references r WHERE r.message_id=m.id)`,
      )
      .get(locale)!;
    const pending = Number(
      db
        .prepare(
          `
   SELECT (SELECT count(*) FROM translations t JOIN messages m ON m.id=t.message_id
     LEFT JOIN revision_translations p ON p.version=? AND p.message_id=t.message_id AND p.locale=t.locale
     WHERE m.archived=0 AND t.text IS NOT p.text)
   + (SELECT count(*) FROM revision_translations p
     LEFT JOIN messages m ON m.id=p.message_id AND m.archived=0
     LEFT JOIN translations t ON t.message_id=m.id AND t.locale=p.locale
     WHERE p.version=? AND t.text IS NULL) n`,
        )
        .get(version, version)?.n,
    );
    return {
      locales,
      editVersion: editVersion(db),
      messages,
      revision: revisionAt(db, version, keys),
      paging: {
        ids,
        page,
        total,
        pending,
        filled: Number(coverage.filled),
        active: Number(coverage.active),
        locale,
      },
    };
  });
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

export function candidates(id: string, locale: string): Candidate[] {
  return queryCatalog((db) => {
    const current = db
      .prepare("SELECT source FROM messages WHERE id=?")
      .get(id);
    if (!current) return [];
    const options = db
      .prepare(
        `SELECT id,source,meaning,archived,text FROM messages m JOIN translations t ON t.message_id=m.id WHERE m.id<>? AND t.locale=?`,
      )
      .all(id, locale);
    return options
      .map((row) => ({
        id: String(row.id),
        source: String(row.source),
        meaning: String(row.meaning),
        archived: !!row.archived,
        text: String(row.text),
        score: similarity(String(current.source), String(row.source)),
      }))
      .filter((row) => row.score >= 0.5)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  });
}
