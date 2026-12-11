import { relative, resolve, sep } from "node:path";
import type { Plugin } from "vite";
import {
  locales,
  type Locale,
  type TranslationTable,
} from "../src/i18n/message.ts";
import { catalogPath, readCatalog } from "./catalog-file.ts";
import { extractFile, scanSources } from "./extract.ts";

const moduleId = "virtual:i18n-messages";
const resolvedId = "\0" + moduleId;

function readSnapshot(root: string) {
  const { revisions } = readCatalog(root);
  const requested = process.env.I18N_REVISION;
  if (requested === "0") return { version: 0, en: {} };
  const snapshot =
    requested === undefined
      ? revisions.at(-1)
      : revisions.find(({ version }) => String(version) === requested);
  if (requested !== undefined && !snapshot)
    throw new Error(`词库版本 ${requested} 不存在。`);
  return snapshot ?? { version: 0, en: {} };
}

export function i18nPlugin(): Plugin {
  let root: string;
  let build: boolean;
  return {
    name: "i18n-messages",
    enforce: "pre",
    configResolved(config) {
      root = config.root;
      build = config.command === "build";
    },
    resolveId(id) {
      if (id === moduleId) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      if (!build) {
        this.addWatchFile(catalogPath(root));
        try {
          const { version, en } = readSnapshot(root);
          return `export const revision = ${version}; export const messages = { zh: {}, en: ${JSON.stringify(en)} }; export const urls = undefined;`;
        } catch (error) {
          this.warn(`开发环境使用源码原文。词库读取失败：${String(error)}`);
          return "export const revision = 0; export const messages = { zh: {}, en: {} }; export const urls = undefined;";
        }
      }

      const { version, en } = readSnapshot(root);
      const { messages, diagnostics } = scanSources(root);
      if (diagnostics.length) this.error(diagnostics.join("\n"));

      const tables: Record<Locale, TranslationTable> = { zh: {}, en: {} };
      const missing: string[] = [];
      for (const [key, message] of [...messages.entries()].sort(([a], [b]) =>
        a < b ? -1 : a > b ? 1 : 0,
      )) {
        tables.zh[key] = message.source;
        if (Object.hasOwn(en, key)) tables.en[key] = en[key];
        else
          missing.push(
            `${message.source} (${message.references[0].file}:${message.references[0].line})`,
          );
      }
      console.info(
        `[i18n] 词库 v${version}，${messages.size} 条源码词条，${missing.length} 条缺少英文译文。`,
      );
      for (const message of missing) this.warn("缺少英文译文：" + message);

      const urls = locales.map((locale) => {
        const ref = this.emitFile({
          type: "asset",
          fileName: `locales/${locale}.json`,
          source: JSON.stringify(tables[locale], null, 2) + "\n",
        });
        return `${locale}: import.meta.ROLLUP_FILE_URL_${ref}`;
      });
      return `export const revision = ${version}; export const urls = { ${urls.join(", ")} }; export const messages = undefined;`;
    },
    configureServer(server) {
      server.watcher.add(catalogPath(root));
    },
    hotUpdate({ file, server }) {
      if (file !== catalogPath(root)) return;
      for (const environment of Object.values(server.environments)) {
        const module = environment.moduleGraph.getModuleById(resolvedId);
        if (module) environment.moduleGraph.invalidateModule(module);
      }
      // An editor may still have an open form, so only the demo reloads.
      if (this.environment.name === "client") {
        this.environment.hot.send({
          type: "custom",
          event: "i18n:catalog-updated",
          data: null,
        });
      }
      return [];
    },
    transform(code, id) {
      if (
        build ||
        !id.startsWith(resolve(root, "src") + sep) ||
        !/\.[jt]sx?$/.test(id)
      )
        return;
      const { diagnostics } = extractFile(code, relative(root, id));
      for (const diagnostic of diagnostics) this.warn(diagnostic);
    },
  };
}
