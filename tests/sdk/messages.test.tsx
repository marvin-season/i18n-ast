import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import {
  msg,
  messageId,
  TranslationProvider,
  useTranslation,
} from "@marvin-season/i18n-ast";
import { scanSources, extractFile } from "@marvin-season/i18n-ast/extract";

it("tracks declarations across config imports without accepting ordinary fields", () => {
  const root = mkdtempSync(join(tmpdir(), "i18n-menu-"));
  try {
    writeFileSync(
      join(root, "menu.ts"),
      `import {msg as mark} from "@marvin-season/i18n-ast";
      export const menus = [{ label: mark("首页"), path: "/" }] as const;`,
    );
    writeFileSync(
      join(root, "config.json"),
      JSON.stringify({ menus: [{ label: { $msg: "首页" } }] }),
    );
    writeFileSync(
      join(root, "page.tsx"),
      `import {useTranslation} from "@marvin-season/i18n-ast";
      import {menus} from "./menu";
      import config from "@/config.json";
      const {t} = useTranslation();
      menus.map(item => t(item.label));
      config.menus.map(item => t(item.label));
      t("首页");
      menus.map(item => t(item.path));`,
    );
    const { messages, diagnostics } = scanSources(root, ".");
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toContain("page.tsx:8:");
    expect(messages.size).toBe(1);
    expect(
      messages.get(messageId("首页"))?.references.map((r) => r.file),
    ).toEqual(["config.json", "menu.ts", "page.tsx"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("validates descriptor declarations", () => {
  expect(extractFile('{"$msg": 42}', "bad.json").diagnostics).toHaveLength(1);
  expect(
    extractFile(
      'import {msg} from "@marvin-season/i18n-ast";msg(name)',
      "bad.ts",
    ).diagnostics,
  ).toHaveLength(1);
});

it("translates static descriptors per request with meaning and variables", () => {
  const title = msg("订单", { meaning: "菜单" });
  const greeting = { $msg: "你好，{{name}}" };
  function Menu() {
    const { t } = useTranslation();
    return (
      <>
        {t(title)}|{t(greeting, { name: "Alex" })}
      </>
    );
  }
  const messages = {
    zh: {},
    en: {
      [messageId("订单", "菜单")]: "Orders",
      [messageId(greeting.$msg)]: "Hello {{name}}",
    },
  };
  const render = (locale: string) =>
    renderToStaticMarkup(
      <TranslationProvider initialLocale={locale} messages={messages}>
        <Menu />
      </TranslationProvider>,
    );
  expect(render("en")).toBe("Orders|Hello Alex");
  expect(render("zh")).toBe("订单|你好，Alex");
});
