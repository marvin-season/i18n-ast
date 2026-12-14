import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import demo from "../package.json" with { type: "json" };

const cwd = mkdtempSync(join(tmpdir(), "i18n-package-"));
const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (key.startsWith("I18N_") || key === "NODE_PATH") delete env[key];
}
env.NEXT_TELEMETRY_DISABLED = "1";
env.PAGES_BASE_PATH = "/i18n-ast";
env.PATH = env.PATH?.split(":")
  .filter((dir) => !dir.includes("node_modules"))
  .join(":");

try {
  execFileSync("npm", ["pack", "--silent", "--pack-destination", cwd], {
    cwd: "packages/i18n-ast",
    stdio: "inherit",
  });
  const [archive] = readdirSync(cwd);
  for (const path of [
    "src",
    "tests/fixture.ts",
    "tests/catalog-sqlite.test.ts",
    "i18n.config.ts",
    "scripts/catalog-sqlite.ts",
    "scripts/import-catalog.ts",
    "tests/sdk/management.test.ts",
    "tests/sdk/consumer.test.ts",
    "tests/sdk/extraction.test.ts",
    "catalog/locales.json",
    "catalog.json",
    "public",
    "next.config.ts",
    "next-env.d.ts",
    "postcss.config.mjs",
    "tsconfig.json",
  ]) {
    cpSync(path, join(cwd, path), { recursive: true });
  }
  const { scripts, dependencies, devDependencies } = demo;
  writeFileSync(
    join(cwd, "package.json"),
    JSON.stringify({
      private: true,
      type: demo.type,
      dependencies: {
        ...dependencies,
        "@marvin-season/i18n-ast": `file:./${archive}`,
      },
      devDependencies,
      scripts: {
        build: scripts.build,
        test: scripts.test,
        "i18n:import": scripts["i18n:import"],
        "i18n:sync": scripts["i18n:sync"],
      },
    }),
  );
  for (const args of [
    ["install", "--prefer-offline", "--no-audit", "--no-fund"],
    ["run", "test"],
    ["run", "i18n:import"],
    ["run", "i18n:sync"],
    ["run", "build"],
  ]) {
    execFileSync("npm", args, { cwd, env, stdio: "inherit" });
  }
  if (!existsSync(join(cwd, "out/index.html")))
    throw new Error("静态构建未生成 out/index.html");
  if (existsSync(join(cwd, "out/api/catalog")))
    throw new Error("静态站不应包含本地词库接口");
  if (existsSync(join(cwd, "out/data/catalog.sqlite")))
    throw new Error("静态站不应包含本地 SQLite 数据库");
  const home = readFileSync(join(cwd, "out/en/index.html"), "utf8");
  const admin = readFileSync(join(cwd, "out/en/admin/index.html"), "utf8");
  if (
    !home.includes('href="/i18n-ast/en/admin/"') ||
    !home.includes('src="/i18n-ast/globe.png"') ||
    !home.includes("unread messages") ||
    !admin.includes('href="/i18n-ast/en/"') ||
    !admin.includes("Export JSON")
  )
    throw new Error("Pages 子路径或英文内容错误");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
