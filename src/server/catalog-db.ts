import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import bundledSeed from "../../catalog/seed.json" with { type: "json" };
import {
  parseCatalog,
  type Catalog,
  type Message,
  type Reference,
} from "../i18n/catalog.ts";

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
  PRAGMA user_version = 1;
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
    SELECT id, source, meaning, archived, COALESCE(text, '') AS en
    FROM messages LEFT JOIN translations ON translations.message_id = id AND locale = 'en'
    ORDER BY messages.rowid
  `,
    )
    .all() as unknown as Array<{
    id: string;
    source: string;
    meaning: string;
    archived: number;
    en: string;
  }>;
  const messages: Record<string, Message> = {};
  for (const { id, source, meaning, en, archived } of rows) {
    messages[id] = {
      source,
      meaning,
      en,
      references: [],
      archived: Boolean(archived),
    };
  }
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
  const revisions = (
    db.prepare("SELECT version FROM revisions ORDER BY version").all() as {
      version: number;
    }[]
  ).map(({ version }) => ({ version, en: {} as Record<string, string> }));
  const released = db
    .prepare(
      `
    SELECT version, message_id, text FROM revision_translations WHERE locale = 'en'
    ORDER BY version, message_id
  `,
    )
    .all() as { version: number; message_id: string; text: string }[];
  for (const row of released)
    revisions[row.version - 1].en[row.message_id] = row.text;
  return { schemaVersion: 1, messages, revisions };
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
    "DELETE FROM translations WHERE message_id = ? AND locale = 'en'",
  );
  const putTranslation = db.prepare(`
    INSERT INTO translations VALUES (?, 'en', ?)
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
    if (message.en) putTranslation.run(id, message.en);
    else clearTranslation.run(id);
    clearReferences.run(id);
    for (const { file, line, column } of message.references)
      addReference.run(id, file, line, column);
  }

  const addRevision = db.prepare("INSERT INTO revisions VALUES (?)");
  const releaseTranslation = db.prepare(
    "INSERT INTO revision_translations VALUES (?, ?, 'en', ?)",
  );
  for (const revision of next.revisions.slice(previous.revisions.length)) {
    changed = true;
    addRevision.run(revision.version);
    for (const [id, text] of Object.entries(revision.en))
      releaseTranslation.run(revision.version, id, text);
  }
  if (changed)
    db.exec(
      "UPDATE catalog_state SET edit_version = edit_version + 1 WHERE id = 1",
    );
}

function withDatabase<T>(operation: (db: DatabaseSync) => T) {
  const path = resolve(
    /* turbopackIgnore: true */ process.env.I18N_DB || "data/i18n.sqlite",
  );
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path, { timeout: 5000 });
  try {
    const schemaVersion = () =>
      db.prepare("PRAGMA user_version").get()?.user_version;
    if (schemaVersion() === 0) {
      transaction(db, true, () => {
        if (schemaVersion() !== 0) return;
        const customSeed = process.env.I18N_SEED;
        const seed = parseCatalog(
          customSeed
            ? readFileSync(/* turbopackIgnore: true */ customSeed, "utf8")
            : JSON.stringify(bundledSeed),
        );
        db.exec(schema);
        storeChanges(
          db,
          { schemaVersion: 1, messages: {}, revisions: [] },
          seed,
        );
      });
    }
    if (schemaVersion() !== 1)
      throw new Error("当前程序无法读取此词库数据库版本。");
    return operation(db);
  } finally {
    db.close();
  }
}

function editVersion(db: DatabaseSync) {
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
