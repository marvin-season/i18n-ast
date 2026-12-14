import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type {
  CatalogAdapter,
  CatalogState,
} from "@marvin-season/i18n-ast/server";

// Serial test processes share this isolated snapshot across CLI and SSR restarts.
function read(): CatalogState | undefined {
  const file = process.env.TEST_CATALOG!;
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined;
}
const adapter: CatalogAdapter = {
  async read() {
    return read();
  },
  async compareAndSet(expected, next) {
    if (read()?.editVersion !== expected) return false;
    writeFileSync(process.env.TEST_CATALOG!, JSON.stringify(next));
    return true;
  },
};
export default {
  sourceLocale: "zh",
  get locales() {
    return JSON.parse(
      readFileSync(join(process.env.TEST_CATALOG!, "../locales.json"), "utf8"),
    );
  },
  adapter,
};
