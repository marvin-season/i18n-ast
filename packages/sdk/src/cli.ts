import {
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync,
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

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      src: { type: "string", default: "src" },
      out: { type: "string" },
      catalog: { type: "string", default: "catalog.json" },
      revision: { type: "string" },
      locales: { type: "string" },
    },
  });
  const [command] = positionals;
  if (
    positionals.length !== 1 ||
    !["scan", "check", "publish", "export"].includes(command)
  )
    throw new Error(
      "i18n-ast scan|check|publish|export [--src src] [--catalog catalog.json] [--out file] [--locales locales.json] [--revision N]",
    );
  const path = values.catalog;
  const catalog: Catalog =
    command === "scan" && !existsSync(path)
      ? { schemaVersion: 2, messages: {}, revisions: [] }
      : parseCatalog(readFileSync(path, "utf8"));
  const { messages, diagnostics } = scanSources(process.cwd(), values.src);
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));
  const changes = pendingChanges(catalog, messages);
  if ((command === "check" || command === "publish") && changes.length)
    throw new Error(changes.join("\n"));
  if (command !== "check") {
    const out = values.out ?? (command === "export" ? "messages.json" : path);
    if (command === "export" && resolve(out) === resolve(path))
      throw new Error("导出文件不能覆盖词库。");
    const data =
      command === "export"
        ? JSON.stringify(
            resourcesFor(
              catalog,
              messages,
              values.revision,
              values.locales
                ? JSON.parse(readFileSync(values.locales, "utf8"))
                : undefined,
            ),
            null,
            2,
          ) + "\n"
        : serializeCatalog(
            command === "scan"
              ? mergeExtraction(catalog, messages)
              : publishCatalog(catalog),
          );
    mkdirSync(dirname(out), { recursive: true });
    const tmp = out + "." + randomUUID() + ".tmp";
    writeFileSync(tmp, data, { flag: "wx" });
    renameSync(tmp, out);
  }
  console.log(`${command} · ${messages.size} 条源码词条`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
