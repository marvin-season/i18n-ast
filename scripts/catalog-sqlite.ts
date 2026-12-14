import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { isDeepStrictEqual } from "node:util";
import type {
  CatalogAdapter,
  CatalogState,
} from "@marvin-season/i18n-ast/admin";
import {
  parseCatalog,
  serializeCatalog,
  type Catalog,
} from "@marvin-season/i18n-ast/catalog";

const schema = `
  CREATE TABLE IF NOT EXISTS catalog_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    edit_version INTEGER NOT NULL,
    snapshot_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY, source TEXT NOT NULL, meaning TEXT NOT NULL,
    refs TEXT NOT NULL, archived INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS translations (
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    locale TEXT NOT NULL, text TEXT NOT NULL,
    PRIMARY KEY (message_id, locale)
  );
  CREATE TABLE IF NOT EXISTS revisions (
    version INTEGER PRIMARY KEY, translations TEXT NOT NULL
  );
`;

function digest(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

function load(db: DatabaseSync): Catalog {
  const messages: Catalog["messages"] = {};
  for (const row of db.prepare("SELECT * FROM messages ORDER BY rowid").all()) {
    messages[String(row.id)] = {
      source: String(row.source),
      meaning: String(row.meaning),
      translations: {},
      references: JSON.parse(String(row.refs)),
      archived: Boolean(row.archived),
    };
  }
  for (const row of db
    .prepare("SELECT * FROM translations ORDER BY rowid")
    .all()) {
    messages[String(row.message_id)].translations[String(row.locale)] = String(
      row.text,
    );
  }
  const revisions = db
    .prepare("SELECT * FROM revisions ORDER BY version")
    .all()
    .map((row) => ({
      version: Number(row.version),
      translations: JSON.parse(String(row.translations)),
    }));
  return { schemaVersion: 2, messages, revisions };
}

function persist(db: DatabaseSync, state: CatalogState, hash: string) {
  const previous = load(db);
  const remove = db.prepare("DELETE FROM messages WHERE id = ?");
  for (const id of Object.keys(previous.messages)) {
    if (!Object.hasOwn(state.catalog.messages, id)) remove.run(id);
  }
  const clearTranslations = db.prepare(
    "DELETE FROM translations WHERE message_id = ?",
  );
  const message = db.prepare(
    `INSERT INTO messages (id, source, meaning, refs, archived) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET source = excluded.source, meaning = excluded.meaning,
       refs = excluded.refs, archived = excluded.archived`,
  );
  const translation = db.prepare(
    "INSERT INTO translations (message_id, locale, text) VALUES (?, ?, ?)",
  );
  const revision = db.prepare(
    "INSERT OR REPLACE INTO revisions (version, translations) VALUES (?, ?)",
  );
  for (const [id, entry] of Object.entries(state.catalog.messages)) {
    const old = previous.messages[id];
    if (isDeepStrictEqual(old, entry)) continue;
    message.run(
      id,
      entry.source,
      entry.meaning,
      JSON.stringify(entry.references),
      Number(entry.archived),
    );
    if (isDeepStrictEqual(old?.translations, entry.translations)) continue;
    clearTranslations.run(id);
    for (const [code, text] of Object.entries(entry.translations))
      translation.run(id, code, text);
  }
  db.prepare("DELETE FROM revisions WHERE version > ?").run(
    state.catalog.revisions.length,
  );
  for (const item of state.catalog.revisions) {
    if (!isDeepStrictEqual(previous.revisions[item.version - 1], item))
      revision.run(item.version, JSON.stringify(item.translations));
  }
  db.prepare(
    "INSERT OR REPLACE INTO catalog_state (id, edit_version, snapshot_hash) VALUES (1, ?, ?)",
  ).run(state.editVersion, hash);
}

function writeSnapshot(path: string, text: string) {
  const tmp = path + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(tmp, text, { flag: "wx" });
    renameSync(tmp, path);
  } finally {
    rmSync(tmp, { force: true });
  }
}

export function catalogSqlite(database: string, snapshot: string) {
  function transaction<T>(
    run: (
      db: DatabaseSync,
      version: number | undefined,
      hash: string | undefined,
    ) => T,
  ) {
    mkdirSync(dirname(database), { recursive: true });
    const db = new DatabaseSync(database);
    try {
      // Acquire the write lock before checking editVersion across CLI and dev processes.
      db.exec(
        "PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; BEGIN IMMEDIATE",
      );
      db.exec(schema);
      const row = db
        .prepare(
          "SELECT edit_version, snapshot_hash FROM catalog_state WHERE id = 1",
        )
        .get();
      const result = run(
        db,
        row && Number(row.edit_version),
        row && String(row.snapshot_hash),
      );
      db.exec("COMMIT");
      return result;
    } finally {
      // Closing also rolls back a transaction when any operation throws.
      db.close();
    }
  }

  function importSnapshot(db: DatabaseSync, version?: number) {
    const text = readFileSync(snapshot, "utf8");
    const state = {
      catalog: parseCatalog(text),
      editVersion: (version ?? -1) + 1,
    };
    persist(db, state, digest(text));
    return state;
  }

  const adapter: CatalogAdapter = {
    async read() {
      return transaction((db, version) => {
        if (version === undefined)
          return existsSync(snapshot) ? importSnapshot(db) : undefined;
        const catalog = load(db);
        if (!existsSync(snapshot)) {
          const text = serializeCatalog(catalog);
          writeSnapshot(snapshot, text);
          db.prepare(
            "UPDATE catalog_state SET snapshot_hash = ? WHERE id = 1",
          ).run(digest(text));
        }
        return { catalog, editVersion: version };
      });
    },
    async compareAndSet(expected, next) {
      return transaction((db, version, hash) => {
        if (version !== expected) return false;
        // Do not overwrite a snapshot changed by a checkout or manual edit.
        if (
          existsSync(snapshot) &&
          digest(readFileSync(snapshot, "utf8")) !== hash
        )
          return false;
        const text = serializeCatalog(next.catalog);
        persist(db, next, digest(text));
        writeSnapshot(snapshot, text);
        return true;
      });
    },
  };
  return {
    ...adapter,
    importSnapshot: () => transaction(importSnapshot),
  };
}
