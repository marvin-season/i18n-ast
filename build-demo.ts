import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const command = process.argv[2] ?? "build";
const configured = existsSync(process.env.I18N_CONFIG ?? "i18n.config.ts");
const adapter = process.env.I18N_ADAPTER ?? (configured ? "custom" : "idb");
const action = command === "setup" ? "dev" : command;
function run(bin: string, ...args: string[]) {
  execFileSync(bin, args, { stdio: "inherit" });
}
if (adapter === "idb") {
  const mode = action === "start" ? "preview" : action;
  run(
    "vite",
    mode,
    "--config",
    "vite.pages.ts",
    ...(mode === "build" ? [] : ["--host", "127.0.0.1", "--port", "3000"]),
  );
} else if (adapter === "custom") {
  const { projectStore } = await import("@marvin-season/i18n-ast/server");
  await projectStore();
  if (command === "setup") run("npm", "run", "i18n:sync");
  if (action !== "start") run("npm", "run", "i18n:export");
  run(
    "next",
    action,
    ...(action === "build" ? [] : ["--hostname", "127.0.0.1"]),
  );
} else {
  throw new Error("I18N_ADAPTER 仅支持 custom 或 idb");
}
