import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  catalogPage,
  executeCatalogAction,
  getTranslations,
  previewPublication,
} from "@marvin-season/i18n-ast/server";

const bin = resolve("node_modules/.bin/i18n-ast");
let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "i18n-consumer-"));
  for (const name of [
    "I18N_DB",
    "I18N_DATA_DIR",
    "I18N_LOCALES",
    "I18N_REVISION",
  ])
    vi.stubEnv(name, undefined);
  vi.spyOn(process, "cwd").mockReturnValue(directory);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});
function cli(...args: string[]) {
  execFileSync(bin, args, { cwd: directory, stdio: "pipe" });
}

it("loads i18n.config.ts and preserves admin locales when presets change", () => {
  mkdirSync(join(directory, "app"));
  mkdirSync(join(directory, "storage"));
  const file = join(directory, "storage/locales.json");
  writeFileSync(file, JSON.stringify({ fr: { label: "Français" } }));
  function configure(code: string) {
    writeFileSync(
      join(directory, "i18n.config.ts"),
      `export default {
        sourceLocale: "zh", defaultLocale: "${code}",
        locales: { zh: { label: "中文" }, ${code}: { label: "${code}" } },
        sqlite: true, src: "app", dataDir: "storage", out: "build/messages.json"
      } as const;`,
    );
  }
  configure("en");
  cli("scan");
  expect(existsSync(join(directory, "storage/i18n.sqlite"))).toBe(true);
  configure("de");
  cli("export");
  expect(existsSync(join(directory, "build/messages.json"))).toBe(true);
  expect(Object.keys(JSON.parse(readFileSync(file, "utf8")))).toEqual([
    "zh",
    "de",
    "fr",
  ]);
});

it("uses one empty SQLite catalog across the CLI and server without app files", () => {
  mkdirSync(join(directory, "src"));
  writeFileSync(
    join(directory, "src/button.ts"),
    'import {useTranslation} from "@marvin-season/i18n-ast"; export function Label(){const {t}=useTranslation(); return t("保存");}',
  );
  expect(() => cli("check", "--sqlite")).toThrow();
  expect(existsSync(join(directory, "data"))).toBe(false);
  cli("scan", "--sqlite");
  cli("check", "--sqlite");
  const page = catalogPage();
  expect(page.paging?.total).toBe(1);
  expect(Object.keys(page.locales)).toEqual(["zh", "en"]);
  const [id] = Object.keys(page.messages);
  executeCatalogAction(
    {
      action: "save",
      id,
      draft: { source: "保存", meaning: "", locale: "en", text: "Save" },
    },
    page.editVersion,
  );
  expect(getTranslations().messages.en[id]).toBeUndefined();
  executeCatalogAction({ action: "publish" }, previewPublication().editVersion);
  expect(getTranslations().messages.en[id]).toBe("Save");
  cli("export", "--sqlite", "--revision", "0");
  const pinned = JSON.parse(
    readFileSync(join(directory, "messages.json"), "utf8"),
  );
  expect(getTranslations(pinned).messages.en[id]).toBeUndefined();
  expect(getTranslations(pinned).messages.zh[id]).toBe("保存");
});

it("installs the project skill repeatedly and preserves local changes", () => {
  cli("install-skill");
  cli("install-skill");
  const file = join(directory, ".agents/skills/i18n-ast-setup/SKILL.md");
  expect(readFileSync(file, "utf8")).toContain("name: i18n-ast-setup");
  writeFileSync(file, "custom");
  expect(() => cli("install-skill")).toThrow();
  expect(readFileSync(file, "utf8")).toBe("custom");
});
