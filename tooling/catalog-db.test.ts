import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { parseCatalog, publishCatalog, saveMessage } from "@marvin-season/i18n-ast/catalog";
import { messageId } from "@marvin-season/i18n-ast/core";
import {
  CatalogConflict,
  readCatalog,
  updateCatalog,
} from "@marvin-season/i18n-ast/server";

it("seeds SQLite once, persists drafts separately, and keeps immutable revisions", () => {
  const directory = mkdtempSync(join(tmpdir(), "i18n-sqlite-test-"));
  const seedPath = "catalog/seed.json";
  const seedContents = readFileSync(seedPath, "utf8");
  const seed = parseCatalog(seedContents);
  vi.stubEnv("I18N_DB", join(directory, "test.sqlite"));
  vi.stubEnv("I18N_SEED", seedPath);
  try {
    const initial = readCatalog();
    expect(initial.catalog).toEqual(seed);
    const id = messageId("张三");
    const draft = updateCatalog(
      (catalog) =>
        saveMessage(catalog, id, {
          ...catalog.messages[id],
          translations: {
            ...catalog.messages[id].translations,
            en: "Sample Name",
          },
        }),
      initial.editVersion,
    );
    expect(readCatalog()).toEqual(draft);
    expect(draft.catalog.revisions).toEqual(seed.revisions);
    expect(() => updateCatalog(publishCatalog, initial.editVersion)).toThrow(
      CatalogConflict,
    );
    const published = updateCatalog(publishCatalog, draft.editVersion).catalog;
    expect(published.revisions.slice(0, -1)).toEqual(seed.revisions);
    expect(published.revisions.at(-1)?.translations.en[id]).toBe("Sample Name");
    vi.stubEnv("I18N_SEED", join(directory, "missing.json"));
    expect(readCatalog().catalog).toEqual(published);
    expect(readFileSync(seedPath, "utf8")).toBe(seedContents);
  } finally {
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  }
});
