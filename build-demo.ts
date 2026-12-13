import { execFileSync } from "node:child_process";

const adapter = process.env.I18N_ADAPTER ?? "sqlite";
if (adapter === "idb") {
  const { build } = await import("vite");
  await build({ configFile: "vite.pages.ts" });
} else if (adapter === "sqlite") {
  execFileSync("npm", ["run", "i18n:export"], { stdio: "inherit" });
  execFileSync("next", ["build"], { stdio: "inherit" });
} else {
  throw new Error("I18N_ADAPTER 仅支持 sqlite 或 idb");
}
