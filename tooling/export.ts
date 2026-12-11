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
  const zh: TranslationTable = {};
  const en: TranslationTable = {};
  for (const id of [...messages.keys()].sort()) {
    const message = messages.get(id)!;
    zh[id] = message.source;
    const translation = snapshot?.en[id];
    if (translation) en[id] = translation;
    else
      console.warn(
        `[i18n] 缺少英文译文：${message.source} (${message.references[0].file}:${message.references[0].line})`,
      );
  }

  const revision = snapshot?.version ?? 0;
  const directory = join(root, "src/i18n/generated");
  mkdirSync(directory, { recursive: true });
  const temporary = join(directory, `messages.${randomUUID()}.tmp`);
  try {
    writeFileSync(
      temporary,
      JSON.stringify(
        { revision, pinned: requested !== undefined, messages: { zh, en } },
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
