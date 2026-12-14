import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { installSkill } from "./install-skill.ts";
import { writeOutput } from "./output.ts";
import { parseArgs } from "node:util";
import { loadProject } from "../server/project.ts";
import { createCatalogStore } from "../admin/store.ts";
import {
  mergeExtraction,
  parseCatalog,
  publishCatalog,
  serializeCatalog,
  type Catalog,
} from "../catalog/index.ts";
import { scanSources, pendingChanges } from "../extract/index.ts";
import { resourcesFor } from "../catalog/resources.ts";

async function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      src: { type: "string" },
      out: { type: "string" },
      catalog: { type: "string" },
      revision: { type: "string" },
      locales: { type: "string" },
    },
  });
  const [command] = positionals;
  if (command === "install-skill" && positionals.length === 1) {
    installSkill();
    return;
  }
  if (
    positionals.length !== 1 ||
    !["scan", "check", "publish", "export"].includes(command)
  )
    throw new Error(
      "i18n-ast install-skill | scan|check|publish|export [--src src] [--catalog catalog.json] [--out file] [--locales locales.json] [--revision N]",
    );
  const config = await loadProject();
  values.src ??= config?.src ?? "src";
  if (command === "export") values.out ??= config?.out;
  const store =
    config?.adapter && !values.catalog
      ? createCatalogStore(config.adapter, config.locales)
      : undefined;
  if (store && (values.locales || (values.out && command !== "export")))
    throw new Error(
      "使用 adapter 时由项目配置提供语种，只有 export 可指定 --out。",
    );

  const { messages, diagnostics } = scanSources(process.cwd(), values.src);
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));
  const path = values.catalog ?? "catalog.json";
  function apply(catalog: Catalog) {
    if (command === "scan") return mergeExtraction(catalog, messages);
    const changes = pendingChanges(catalog, messages);
    if (changes.length) throw new Error(changes.join("\n"));
    return command === "publish" ? publishCatalog(catalog) : catalog;
  }
  if (store && (command === "scan" || command === "publish")) {
    await store.updateCatalog(apply);
  } else {
    const state = await store?.readCatalog();
    const catalog: Catalog =
      state?.catalog ??
      (command === "scan" && !existsSync(path)
        ? { schemaVersion: 2, messages: {}, revisions: [] }
        : parseCatalog(readFileSync(path, "utf8")));
    if (command === "export") {
      const out = values.out ?? "messages.json";
      const locales = values.locales
        ? JSON.parse(readFileSync(values.locales, "utf8"))
        : config?.locales;
      if (
        [
          path,
          values.locales,
          process.env.I18N_CONFIG ?? "i18n.config.ts",
        ].some((file) => file && resolve(file) === resolve(out))
      )
        throw new Error("导出文件不能覆盖词库或语种配置。");
      const requested =
        values.revision ??
        process.env.I18N_REVISION ??
        config?.revision?.toString();
      const resources = resourcesFor(catalog, messages, requested, locales);
      writeOutput(out, JSON.stringify(resources, null, 2) + "\n");
    } else {
      const next = apply(catalog);
      if (command !== "check")
        writeOutput(values.out ?? path, serializeCatalog(next));
    }
  }
  console.log(`${command} · ${messages.size} 条源码词条`);
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
