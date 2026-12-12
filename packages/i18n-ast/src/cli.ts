import {
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  rmSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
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
      src: { type: "string", default: "src" },
      out: { type: "string" },
      catalog: { type: "string" },
      sqlite: { type: "boolean" },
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
    else if (readFileSync(file, "utf8") !== skill)
      throw new Error(file + " 已存在，未覆盖。");
    console.log("已安装项目技能 $i18n-ast-setup");
    return;
  }
  if (
    positionals.length !== 1 ||
    !["scan", "check", "publish", "export"].includes(command)
  )
    throw new Error(
      "i18n-ast install-skill | scan|check|publish|export [--src src] [--catalog catalog.json | --sqlite] [--out file] [--locales locales.json] [--revision N]",
    );
  if (
    values.sqlite &&
    (values.catalog || values.locales || (values.out && command !== "export"))
  )
    throw new Error(
      "SQLite 使用 I18N_DB 和 I18N_LOCALES，只有 export 可指定 --out。",
    );

  const { messages, diagnostics } = scanSources(process.cwd(), values.src);
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));
  const path = values.catalog ?? "catalog.json";
  const db = values.sqlite ? await import("./server/catalog-db.ts") : undefined;
  function apply(catalog: Catalog) {
    if (command === "scan") return mergeExtraction(catalog, messages);
    const changes = pendingChanges(catalog, messages);
    if (changes.length) throw new Error(changes.join("\n"));
    return command === "publish" ? publishCatalog(catalog) : catalog;
  }
  if (db && (command === "scan" || command === "publish")) {
    db.updateCatalog(apply);
  } else {
    const catalog: Catalog = db
      ? command === "check"
        ? db.inspectCatalog()
        : db.readCatalog().catalog
      : command === "scan" && !existsSync(path)
        ? { schemaVersion: 2, messages: {}, revisions: [] }
        : parseCatalog(readFileSync(path, "utf8"));
    if (command === "export") {
      const out = values.out ?? "messages.json";
      const locales = db
        ? (await import("./server/locales.ts")).readLocales()
        : values.locales
          ? JSON.parse(readFileSync(values.locales, "utf8"))
          : undefined;
      const inputs = db
        ? [
            db.databasePath(),
            (await import("./server/locales.ts")).configPath(),
          ]
        : [path, values.locales];
      if (inputs.some((file) => file && resolve(file) === resolve(out)))
        throw new Error("导出文件不能覆盖词库或语种配置。");
      const requested =
        values.revision ?? (db ? process.env.I18N_REVISION : undefined);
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
