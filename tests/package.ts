import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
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
    "catalog/locales.json",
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
      scripts: { build: scripts.build },
    }),
  );
  for (const args of [
    ["install", "--no-audit", "--no-fund"],
    ["run", "build"],
  ]) {
    execFileSync("npm", args, { cwd, env, stdio: "inherit" });
  }
  if (!existsSync(join(cwd, "out/index.html")))
    throw new Error("静态构建未生成 out/index.html");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
