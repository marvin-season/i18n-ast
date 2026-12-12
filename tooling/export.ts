import { readLocales } from "../src/server/locales.ts";
import { defaultLocale } from "../src/i18n/config.ts";
import { randomUUID } from "node:crypto";
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { TranslationTable } from "../src/i18n/message.ts";
import { readCatalog } from "../src/server/catalog-db.ts";
import { scanSources } from "./extract.ts";

try {
  const root = process.cwd();
  const requested = process.env.I18N_REVISION;
  const { catalog } = readCatalog();
  const snapshot =
    requested === undefined
      ? catalog.revisions.at(-1)
      : catalog.revisions.find(({ version }) => String(version) === requested);
  if (requested !== undefined && requested !== "0" && !snapshot) {
    throw new Error(`词库版本 ${requested} 不存在。`);
  }

  const { messages, diagnostics } = scanSources(root);
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));
  const locales = readLocales();
  const resources: Record<string, TranslationTable> = {};
  for (const [code, { label }] of Object.entries(locales)) {
    const table: TranslationTable = {};
    for (const [id, message] of messages) {
      const translation =
        code === defaultLocale
          ? message.source
          : snapshot?.translations[code]?.[id];
      if (translation) table[id] = translation;
      else
        console.warn(
          `[i18n] 缺少 ${label} 译文：${message.source} (${message.references[0].file}:${message.references[0].line})`,
        );
    }
    resources[code] = table;
  }

  const revision = snapshot?.version ?? 0;
  const directory = join(root, "src/i18n/generated");
  mkdirSync(directory, { recursive: true });
  const temporary = join(directory, `messages.${randomUUID()}.tmp`);
  try {
    writeFileSync(
      temporary,
      JSON.stringify(
        {
          revision,
          pinned: requested !== undefined,
          messages: resources,
        },
        null,
        2,
      ) + "\n",
      { flag: "wx" },
    );
    renameSync(temporary, join(directory, "messages.json"));
  } finally {
    rmSync(temporary, { force: true });
  }
  console.log(
    `[i18n] 已导出词库 v${revision}，共 ${messages.size} 条源码词条。`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
