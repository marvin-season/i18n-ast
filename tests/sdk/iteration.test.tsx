import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Trans,
  TranslationProvider,
  useTranslation,
  messageId,
  validateTranslation,
} from "@marvin-season/i18n-ast";
import { extractFile, pendingChanges } from "@marvin-season/i18n-ast/extract";
import { preview } from "@marvin-season/i18n-ast/admin";

const source = "共 {{count}} 件商品";
const id = messageId(source);
const forms =
  "@plural\none {{count}} товар\nfew {{count}} товара\nmany {{count}} товаров\nother {{count}} товара";
function Sentence({ count }: { count: number }) {
  const translation = useTranslation();
  return (
    <>
      <Trans>共 {count} 件商品</Trans>|
      {translation.t("共 {{count}} 件商品", { count })}
    </>
  );
}
describe("plural branches", () => {
  it.each([
    [1, "товар"],
    [2, "товара"],
    [5, "товаров"],
    [21, "товар"],
  ] as const)("renders %i", (count, word) => {
    const expected = count + " " + word;
    expect(
      renderToStaticMarkup(
        <TranslationProvider
          initialLocale="ru"
          messages={{ zh: {}, ru: { [id]: forms } }}
        >
          <Sentence count={count} />
        </TranslationProvider>,
      ),
    ).toBe(expected + "|" + expected);
  });
  it("validates each branch", () => {
    expect(() =>
      validateTranslation(source, forms.replace("{{count}}", "")),
    ).toThrow("占位符");
    expect(() =>
      validateTranslation(source, forms.replace("other", "one")),
    ).toThrow("重复");
  });
});
it("identifies member calls and reports sync changes", () => {
  const { messages, diagnostics } = extractFile(
    'import {useTranslation} from "@marvin-season/i18n-ast"; const tr=useTranslation();tr.t("保存");tr.t(name);useTranslation().t("新增")',
    "client.ts",
  );
  expect(diagnostics[0]).toContain("client.ts:1:");
  expect(messages.map((m) => m.source)).toEqual(["保存", "新增"]);
  const a = {
    ...messages[0],
    references: [],
    archived: false,
    translations: {},
  };
  expect(
    pendingChanges(
      {
        schemaVersion: 2,
        revisions: [],
        messages: { a, b: { ...a, references: messages[0].references } },
      },
      new Map([
        ["a", messages[0]],
        ["c", messages[1]],
      ]),
    ).map((v) => v.split(" ")[0]),
  ).toEqual(["引用变化", "新增", "归档"]);
});
it("lists all locales, separates removals and excludes unreferenced drafts", () => {
  const a = {
    source,
    meaning: "",
    archived: false,
    translations: {},
    references: ["a", "b"].map((file) => ({ file, line: 1, column: 2 })),
  };
  const rows = preview({
    editVersion: 1,
    locales: { ko: { label: "한국어", formatLocale: "ko" } },
    messages: {
      a,
      b: { ...a, references: [] },
      c: { ...a, references: [], archived: true },
    },
    revision: { version: 1, translations: { en: { a: "A", c: "C", d: "D" } } },
  });
  expect(rows[0].details.map((d) => d.reason)).toEqual([
    "清空",
    "归档",
    "删除",
  ]);
  expect(rows[1].missing).toBe(1);
  expect(rows[1].details[0].references).toHaveLength(2);
});
it("combines native fallback resources and published entries in the default namespace", () => {
  function Labels() {
    const { t } = useTranslation();
    return (
      <>
        {t("保存")}|{t("取消")}
      </>
    );
  }
  const options = {
    lng: "de",
    fallbackLng: ["fr"],
    defaultNS: "app",
    ns: ["app"],
    react: { useSuspense: false },
    resources: {
      fr: { app: { [messageId("取消")]: "Annuler" } },
      de: { app: { [messageId("保存")]: "Original" } },
    },
  };
  const messages = { de: { [messageId("保存")]: "Speichern" } };
  expect(
    renderToStaticMarkup(
      <TranslationProvider i18next={options} messages={messages}>
        <Labels />
      </TranslationProvider>,
    ),
  ).toBe("Speichern|Annuler");
  expect(options.resources.de.app[messageId("保存")]).toBe("Original");
});
