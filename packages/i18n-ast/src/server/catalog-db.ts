import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  parseCatalog,
  type Catalog,
  type Message,
  type Reference,
} from "../catalog.ts";

const schema = `
  CREATE TABLE catalog_state (id INTEGER PRIMARY KEY CHECK (id = 1), edit_version INTEGER NOT NULL);
  INSERT INTO catalog_state VALUES (1, 0);
  CREATE TABLE messages (
    id TEXT PRIMARY KEY, source TEXT NOT NULL, meaning TEXT NOT NULL,
    archived INTEGER NOT NULL CHECK (archived IN (0, 1))
  );
  CREATE TABLE translations (
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    locale TEXT NOT NULL, text TEXT NOT NULL,
    PRIMARY KEY (message_id, locale)
  );
  CREATE TABLE source_references (
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    file TEXT NOT NULL, line INTEGER NOT NULL, column INTEGER NOT NULL,
    PRIMARY KEY (message_id, file, line, column)
  );
  CREATE TABLE revisions (version INTEGER PRIMARY KEY);
  CREATE TABLE revision_translations (
    version INTEGER NOT NULL REFERENCES revisions(version) ON DELETE CASCADE,
    message_id TEXT NOT NULL, locale TEXT NOT NULL, text TEXT NOT NULL,
    PRIMARY KEY (version, message_id, locale)
  );
  PRAGMA user_version = 2;
`;

export class CatalogConflict extends Error {}

function transaction<T>(db: DatabaseSync, write: boolean, operation: () => T) {
  db.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
  try {
    const result = operation();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function loadCatalog(db: DatabaseSync): Catalog {
  const rows = db
    .prepare(
      `
    SELECT id, source, meaning, archived FROM messages ORDER BY rowid
  `,
    )
    .all() as unknown as Array<{
    id: string;
    source: string;
    meaning: string;
    archived: number;
  }>;
  const messages: Record<string, Message> = {};
  for (const { id, source, meaning, archived } of rows) {
    messages[id] = {
      source,
      meaning,
      translations: {},
      references: [],
      archived: Boolean(archived),
    };
  }
  const translations = db
    .prepare("SELECT message_id, locale, text FROM translations")
    .all() as { message_id: string; locale: string; text: string }[];
  for (const { message_id, locale, text } of translations)
    messages[message_id].translations[locale] = text;
  const references = db
    .prepare(
      `
      SELECT message_id, file, line, column FROM source_references ORDER BY rowid
  `,
    )
    .all() as unknown as Array<Reference & { message_id: string }>;
  for (const { message_id, ...reference } of references) {
    messages[message_id].references.push(reference);
  }
  const revisions: Catalog["revisions"] = (
    db.prepare("SELECT version FROM revisions ORDER BY version").all() as {
      version: number;
    }[]
  ).map(({ version }) => ({ version, translations: {} }));
  const released = db
    .prepare(
      `
    SELECT version, message_id, locale, text FROM revision_translations
    ORDER BY version, message_id
  `,
    )
    .all() as {
    version: number;
    message_id: string;
    locale: string;
    text: string;
  }[];
  for (const row of released)
    (revisions[row.version - 1].translations[row.locale] ??= {})[
      row.message_id
    ] = row.text;
  return { schemaVersion: 2, messages, revisions };
}

function storeChanges(db: DatabaseSync, previous: Catalog, next: Catalog) {
  const deleteMessage = db.prepare("DELETE FROM messages WHERE id = ?");
  const putMessage = db.prepare(`
    INSERT INTO messages VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET source = excluded.source, meaning = excluded.meaning, archived = excluded.archived
  `);
  const clearReferences = db.prepare(
    "DELETE FROM source_references WHERE message_id = ?",
  );
  const addReference = db.prepare(
    "INSERT INTO source_references VALUES (?, ?, ?, ?)",
  );
  const clearTranslation = db.prepare(
    "DELETE FROM translations WHERE message_id = ?",
  );
  const putTranslation = db.prepare(`
    INSERT INTO translations VALUES (?, ?, ?)
    ON CONFLICT(message_id, locale) DO UPDATE SET text = excluded.text
  `);
  let changed = false;
  for (const id of Object.keys(previous.messages)) {
    if (Object.hasOwn(next.messages, id)) continue;
    deleteMessage.run(id);
    changed = true;
  }
  for (const [id, message] of Object.entries(next.messages)) {
    const old = previous.messages[id];
    if (JSON.stringify(old) === JSON.stringify(message)) continue;
    changed = true;
    putMessage.run(
      id,
      message.source,
      message.meaning,
      Number(message.archived),
    );
    clearTranslation.run(id);
    for (const [locale, text] of Object.entries(message.translations))
      putTranslation.run(id, locale, text);
    clearReferences.run(id);
    for (const { file, line, column } of message.references)
      addReference.run(id, file, line, column);
  }

  const addRevision = db.prepare("INSERT INTO revisions VALUES (?)");
  const releaseTranslation = db.prepare(
    "INSERT INTO revision_translations VALUES (?, ?, ?, ?)",
  );
  for (const revision of next.revisions.slice(previous.revisions.length)) {
    changed = true;
    addRevision.run(revision.version);
    for (const [locale, table] of Object.entries(revision.translations))
      for (const [id, text] of Object.entries(table))
        releaseTranslation.run(revision.version, id, locale, text);
  }
  if (changed)
    db.exec(
      "UPDATE catalog_state SET edit_version = edit_version + 1 WHERE id = 1",
    );
}

export function databasePath() {
  return resolve(
    /* turbopackIgnore: true */ process.env.I18N_DB ||
      resolve(process.env.I18N_DATA_DIR || "data", "i18n.sqlite"),
  );
}

function seedCatalog(): Catalog {
  const path = process.env.I18N_SEED || resolve("catalog/seed.json");
  if (!process.env.I18N_SEED && !existsSync(path))
    return { schemaVersion: 2, messages: {}, revisions: [] };
  return parseCatalog(readFileSync(/* turbopackIgnore: true */ path, "utf8"));
}

export function inspectCatalog() {
  const path = databasePath();
  if (!existsSync(path)) return seedCatalog();
  const db = new DatabaseSync(path, { readOnly: true, timeout: 5000 });
  try {
    return transaction(db, false, () => {
      const version = db.prepare("PRAGMA user_version").get()?.user_version;
      if (!version) return seedCatalog();
      if (version !== 2) throw new Error("当前程序无法读取此词库数据库版本。");
      return loadCatalog(db);
    });
  } finally {
    db.close();
  }
}

function withDatabase<T>(operation: (db: DatabaseSync) => T) {
  const path = databasePath();
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path, { timeout: 5000 });
  try {
    const schemaVersion = () =>
      db.prepare("PRAGMA user_version").get()?.user_version;
    if (schemaVersion() === 0) {
      transaction(db, true, () => {
        if (schemaVersion() !== 0) return;
        const seed = seedCatalog();
        db.exec(schema);
        storeChanges(
          db,
          { schemaVersion: 2, messages: {}, revisions: [] },
          seed,
        );
      });
    }
    if (schemaVersion() !== 2)
      throw new Error("当前程序无法读取此词库数据库版本。");
    return operation(db);
  } finally {
    db.close();
  }
}

export function editVersion(db: DatabaseSync) {
  return Number(
    db.prepare("SELECT edit_version FROM catalog_state WHERE id = 1").get()
      ?.edit_version,
  );
}

export function readCatalog() {
  return withDatabase((db) =>
    transaction(db, false, () => ({
      catalog: loadCatalog(db),
      editVersion: editVersion(db),
    })),
  );
}

export function updateCatalog(
  change: (catalog: Catalog) => Catalog,
  expectedVersion?: number,
) {
  return withDatabase((db) =>
    transaction(db, true, () => {
      const version = editVersion(db);
      if (expectedVersion !== undefined && version !== expectedVersion) {
        throw new CatalogConflict("词库已有更新，请刷新后再试。");
      }
      const previous = loadCatalog(db);
      const catalog = change(previous);
      storeChanges(db, previous, catalog);
      return { catalog, editVersion: editVersion(db) };
    }),
  );
}

export function queryCatalog<T>(read: (db: DatabaseSync) => T) {
  return withDatabase((db) => transaction(db, false, () => read(db)));
}

export function revisionAt(db: DatabaseSync, version: number, keys?: string) {
  if (!version) return;
  const translations: Catalog["revisions"][number]["translations"] = {};
  const sql =
    "SELECT message_id,locale,text FROM revision_translations WHERE version=?" +
    (keys ? " AND message_id IN (SELECT value FROM json_each(?))" : "");
  for (const row of db.prepare(sql).all(version, ...(keys ? [keys] : []))) {
    (translations[String(row.locale)] ??= {})[String(row.message_id)] = String(
      row.text,
    );
  }
  return { version, translations };
}

export function latestRevision() {
  return queryCatalog((db) =>
    revisionAt(
      db,
      Number(db.prepare("SELECT max(version) v FROM revisions").get()?.v ?? 0),
    ),
  );
}
