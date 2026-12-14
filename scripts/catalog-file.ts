import { createHash } from "node:crypto";
import {
  closeSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import type { CatalogAdapter } from "@marvin-season/i18n-ast/admin";
import {
  parseCatalog,
  serializeCatalog,
} from "@marvin-season/i18n-ast/catalog";

function readFile(path: string) {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
}

function digest(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

export function catalogFile(path: string): CatalogAdapter {
  // Keep local edit versions out of the distributable JSON schema.
  const metadata = path + ".local";
  const pending = path + ".pending.local";
  const temporary = path + ".version.local";

  function read() {
    const text = readFile(path);
    if (text === undefined) return;
    const hash = digest(text);
    const saved = JSON.parse(readFile(metadata) ?? "null");
    // A manual edit or a checkout invalidates the last recorded version.
    const editVersion =
      saved?.hash === hash
        ? saved.editVersion
        : Number.parseInt(hash.slice(0, 12), 16);
    return { catalog: parseCatalog(text), editVersion };
  }

  return {
    async read() {
      return read();
    },
    async compareAndSet(expected, next) {
      // Exclusive creation serializes writes across dev workers and CLI scans.
      try {
        closeSync(openSync(pending, "wx"));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
        throw error;
      }
      try {
        if (read()?.editVersion !== expected) {
          rmSync(pending);
          return false;
        }
        const text = serializeCatalog(next.catalog);
        writeFileSync(pending, text);
        const version = { hash: digest(text), editVersion: next.editVersion };
        writeFileSync(temporary, JSON.stringify(version));
        renameSync(temporary, metadata);
        renameSync(pending, path);
        return true;
      } catch (error) {
        rmSync(temporary, { force: true });
        rmSync(pending, { force: true });
        throw error;
      }
    },
  };
}
