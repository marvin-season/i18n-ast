import { execFileSync } from "node:child_process";
import {
  cpSync,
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
    "build-demo.ts",
    "tests/fixture.ts",
    "catalog/locales.json",
    "next.config.ts",
    "postcss.config.mjs",
    "tsconfig.json",
    "tests/deployment.ts",
  ]) {
    cpSync(path, join(cwd, path), { recursive: true });
  }
  rmSync(join(cwd, "src/i18n/generated"), { recursive: true, force: true });
  env.I18N_CONFIG = join(cwd, "tests/fixture.ts");
  env.TEST_CATALOG = join(cwd, "catalog/test-state.json");
  const { scripts, dependencies } = demo;
  writeFileSync(
    join(cwd, "package.json"),
    JSON.stringify({
      private: true,
      type: demo.type,
      dependencies: {
        ...dependencies,
        "@marvin-season/i18n-ast": `file:./${archive}`,
      },
      devDependencies: demo.devDependencies,
      scripts: {
        build: scripts.build,
        "i18n:sync": scripts["i18n:sync"],
        "i18n:export": scripts["i18n:export"],
        "test:deployment": scripts["test:deployment"],
      },
    }),
  );
  for (const args of [
    ["install", "--no-audit", "--no-fund"],
    ["run", "i18n:sync"],
    ["run", "build"],
    ["run", "test:deployment"],
  ]) {
    execFileSync("npm", args, { cwd, env, stdio: "inherit" });
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
