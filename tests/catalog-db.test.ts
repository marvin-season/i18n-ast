import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import {
  mergeExtraction,
  publishCatalog,
  saveMessage,
} from "@marvin-season/i18n-ast/catalog";
import { scanSources } from "@marvin-season/i18n-ast/extract";
import { messageId } from "@marvin-season/i18n-ast/core";
import {
  CatalogConflict,
  readCatalog,
  updateCatalog,
} from "@marvin-season/i18n-ast/server";

it("starts empty and preserves drafts and immutable revisions across syncs", () => {
  const directory = mkdtempSync(join(tmpdir(), "i18n-sqlite-test-"));
  vi.stubEnv("I18N_DB", join(directory, "test.sqlite"));
  try {
    expect(readCatalog()).toEqual({
      catalog: { schemaVersion: 2, messages: {}, revisions: [] },
      editVersion: 0,
    });
    const { messages } = scanSources(process.cwd());
    const sync = () =>
      updateCatalog((catalog) => mergeExtraction(catalog, messages));
    const initial = sync();
    const id = messageId("用原文写 React");
    const draft = updateCatalog(
      (catalog) =>
        saveMessage(catalog, id, {
          ...catalog.messages[id],
          translations: {
            ...catalog.messages[id].translations,
            en: "Write React in your language",
          },
        }),
      initial.editVersion,
    );
    expect(readCatalog()).toEqual(draft);
    expect(sync()).toEqual(draft);
    expect(draft.catalog.revisions).toEqual([]);
    expect(() => updateCatalog(publishCatalog, initial.editVersion)).toThrow(
      CatalogConflict,
    );
    const published = updateCatalog(publishCatalog, draft.editVersion).catalog;
    updateCatalog((catalog) =>
      saveMessage(catalog, id, {
        ...catalog.messages[id],
        translations: { en: "New draft" },
      }),
    );
    const synced = sync().catalog;
    expect(synced.messages[id].translations.en).toBe("New draft");
    expect(synced.revisions).toEqual(published.revisions);
    expect(synced.revisions[0].translations.en[id]).toBe(
      "Write React in your language",
    );
  } finally {
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  }
});
