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
import { getTranslations, projectStore } from "@marvin-season/i18n-ast/server";

const bin = resolve("node_modules/.bin/i18n-ast");
let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "i18n-consumer-"));
  vi.stubEnv("TEST_CATALOG", join(directory, "state.json"));
  vi.stubEnv("I18N_CONFIG", resolve("tests/fixture.ts"));
  vi.stubEnv("I18N_REVISION", undefined);
  writeFileSync(
    join(directory, "locales.json"),
    JSON.stringify({ zh: { label: "中文" }, en: { label: "English" } }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});
function cli(...args: string[]) {
  execFileSync(bin, args, { cwd: directory, stdio: "pipe" });
}

it("loads i18n.config.ts and preserves admin locales when presets change", async () => {
  mkdirSync(join(directory, "app"));
  const file = join(directory, "i18n.config.ts");
  vi.stubEnv("I18N_CONFIG", file);
  const fixture = resolve("tests/fixture.ts");
  function configure(code: string) {
    writeFileSync(
      join(directory, "i18n.config.ts"),
      `import fixture from '${fixture}'; export default {
        sourceLocale: "zh", defaultLocale: "${code}",
        locales: { zh: { label: "中文" }, ${code}: { label: "${code}" } },
        adapter: fixture.adapter, src: "app", out: "build/messages.json"
      } as const;`,
    );
  }
  configure("en");
  cli("scan");
  const store = await projectStore();
  await store.executeCatalogAction(
    {
      action: "addLocale",
      draft: { code: "fr", label: "Français", formatLocale: "fr" },
    },
    0,
  );
  configure("de");
  cli("export");
  expect(existsSync(join(directory, "build/messages.json"))).toBe(true);
  expect(
    Object.keys(
      JSON.parse(readFileSync(join(directory, "build/messages.json"), "utf8"))
        .messages,
    ),
  ).toEqual(["zh", "de", "fr"]);
});

it("shares the configured adapter across the CLI and server", async () => {
  mkdirSync(join(directory, "src"));
  writeFileSync(
    join(directory, "src/button.ts"),
    'import {useTranslation} from "@marvin-season/i18n-ast"; export function Label(){const {t}=useTranslation(); return t("保存");}',
  );
  expect(() => cli("check")).toThrow();
  expect(existsSync(join(directory, "state.json"))).toBe(false);
  cli("scan");
  cli("check");
  const store = await projectStore();
  const page = await store.catalogPage();
  expect(page.paging?.total).toBe(1);
  expect(Object.keys(page.locales)).toEqual(["zh", "en"]);
  const [id] = Object.keys(page.messages);
  await store.executeCatalogAction(
    {
      action: "save",
      id,
      draft: { source: "保存", meaning: "", locale: "en", text: "Save" },
    },
    page.editVersion,
  );
  expect(getTranslations(await store.read()).messages.en[id]).toBeUndefined();
  cli("publish");
  cli("scan");
  expect(getTranslations(await store.read()).messages.en[id]).toBe("Save");
  cli("export", "--revision", "0");
  const pinned = JSON.parse(
    readFileSync(join(directory, "messages.json"), "utf8"),
  );
  expect(
    getTranslations(await store.read(), pinned).messages.en[id],
  ).toBeUndefined();
  expect(getTranslations(await store.read(), pinned).messages.zh[id]).toBe(
    "保存",
  );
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
