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

it("uses only the locales in the current i18n.config.ts", async () => {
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
  const response = await store.catalogHandlers.POST(
    new Request("http://localhost/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        editVersion: 0,
        command: {
          action: "addLocale",
          draft: { code: "fr", label: "Français" },
        },
      }),
    }),
  );
  expect(response.status).toBe(400);
  expect(Object.keys((await store.read()).locales)).toEqual(["zh", "en"]);
  expect(await store.readCatalog()).not.toHaveProperty("locales");
  configure("de");
  cli("export");
  expect(existsSync(join(directory, "build/messages.json"))).toBe(true);
  expect(
    Object.keys(
      JSON.parse(readFileSync(join(directory, "build/messages.json"), "utf8"))
        .messages,
    ),
  ).toEqual(["zh", "de"]);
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

it("scans into JSON without configuration, an adapter or publication", () => {
  vi.stubEnv("I18N_CONFIG", undefined);
  mkdirSync(join(directory, "src"));
  writeFileSync(
    join(directory, "src/label.ts"),
    'import {msg} from "@marvin-season/i18n-ast"; export const label = msg("保存")',
  );
  cli("scan");
  const path = join(directory, "catalog.json");
  const catalog = JSON.parse(readFileSync(path, "utf8"));
  const [id] = Object.keys(catalog.messages);
  catalog.messages[id].translations.en = "Save";
  writeFileSync(path, JSON.stringify(catalog));
  cli("scan");
  cli("check");
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(catalog);
  expect(catalog.revisions).toEqual([]);
  expect(existsSync(join(directory, "state.json"))).toBe(false);
});
