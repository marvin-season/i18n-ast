import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { messageId } from "@marvin-season/i18n-ast/core";
import {
  latestRevision,
  queryCatalog,
  readCatalog,
} from "@marvin-season/i18n-ast/server";
import { catalogPage } from "@marvin-season/i18n-ast/server";
const dir = mkdtempSync(join(tmpdir(), "catalog-bench-"));
process.env.I18N_DB = join(dir, "bench.db");
process.env.I18N_SEED = join(dir, "seed.json");
process.env.I18N_LOCALES = join(dir, "locales.json");
function measure(read: () => unknown) {
  const bytes = Buffer.byteLength(JSON.stringify(read()));
  const samples = Array.from({ length: 15 }, () => {
    const start = performance.now();
    read();
    return performance.now() - start;
  }).sort((a, b) => a - b);
  return { bytes, medianMs: samples[7].toFixed(2) };
}
try {
  writeFileSync(
    process.env.I18N_SEED,
    JSON.stringify({ schemaVersion: 2, messages: {}, revisions: [] }),
  );
  writeFileSync(
    process.env.I18N_LOCALES,
    JSON.stringify({ zh: { label: "中文" }, en: { label: "English" } }),
  );
  queryCatalog((db) => {
    const add = db.prepare("INSERT INTO messages VALUES (?,?,'',0)");
    const link = db.prepare(
      "INSERT INTO source_references VALUES (?,'client.tsx',?,1)",
    );
    const draft = db.prepare("INSERT INTO translations VALUES (?,'en',?)");
    for (let i = 1; i <= 2000; i++) {
      const source = "示例词条 " + i;
      const id = messageId(source);
      add.run(id, source);
      link.run(id, i);
      draft.run(id, "Example " + i);
    }
  });
  let next = 1;
  for (const limit of [1, 100]) {
    queryCatalog((db) => {
      while (next <= limit) {
        db.prepare("INSERT INTO revisions VALUES (?)").run(next);
        db.prepare(
          "INSERT INTO revision_translations SELECT ?,message_id,locale,text FROM translations",
        ).run(next++);
      }
    });
    console.log(limit, {
      latest: measure(latestRevision),
      page: measure(catalogPage),
    });
    if (limit === 1)
      console.log(
        "full view",
        measure(() => {
          const { catalog, editVersion } = readCatalog();
          return {
            messages: catalog.messages,
            revision: catalog.revisions.at(-1),
            locales: { zh: { label: "中文" }, en: { label: "English" } },
            editVersion,
          };
        }),
      );
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
