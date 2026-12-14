import {
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  rmSync,
} from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadProject } from "./project.ts";
import { createCatalogStore } from "./catalog-store.ts";
import {
  mergeExtraction,
  parseCatalog,
  publishCatalog,
  serializeCatalog,
  type Catalog,
} from "./catalog.ts";
import { scanSources, pendingChanges } from "./extract.ts";
import { resourcesFor } from "./resources.ts";

function writeOutput(out: string, data: string) {
  mkdirSync(dirname(out), { recursive: true });
  const tmp = out + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(tmp, data, { flag: "wx" });
    renameSync(tmp, out);
  } finally {
    rmSync(tmp, { force: true });
  }
}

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
    const file = ".agents/skills/i18n-ast-setup/SKILL.md";
    const skill = readFileSync(
      new URL("../skills/i18n-ast-setup/SKILL.md", import.meta.url),
      "utf8",
    );
    mkdirSync(dirname(file), { recursive: true });
    if (!existsSync(file)) writeFileSync(file, skill, { flag: "wx" });
    else {
      const installed = readFileSync(file, "utf8");
      if (installed !== skill) {
        const originalSkills = [
          "4f88f59b40d1e2f94b9d6758ee0e5484f3da9b9fc8b188648399fa7337a08f14",
          "f3ee0fd555431bd0d57d7131aee6e9aa7e9a61cb2d2e0a13fb33e3877679e87d",
          "0aaa0fe31abe23ab0a60990f4b1aaafd7b4fd4c973147fe097a41fbd2638f289",
        ];
        if (
          !originalSkills.includes(
            createHash("sha256").update(installed).digest("hex"),
          )
        )
          throw new Error(file + " 已有本地修改，未覆盖。");
        writeOutput(file, skill);
      }
    }
    console.log("已安装项目技能 $i18n-ast-setup");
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
