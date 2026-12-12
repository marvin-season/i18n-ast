import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Trans as Text, useTranslation } from "@marvin-season/i18n-ast";
import { publicationChanges } from "@marvin-season/i18n-ast/admin";
import CatalogAdmin from "../src/admin/CatalogAdmin.tsx";
import MessageEditor from "../src/admin/MessageEditor.tsx";
import RootLayout from "../src/app/layout.tsx";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import { messageId } from "@marvin-season/i18n-ast/core";

const { cookies } = vi.hoisted(() => ({ cookies: vi.fn() }));
vi.mock("next/headers", () => ({ cookies }));
vi.mock("../src/app/page-locales.ts", () => ({
  getPageLocales: () => locales,
}));

const locales = {
  zh: { label: "简体中文", formatLocale: "zh-CN" },
  en: { label: "English", formatLocale: "en-US" },
};
const messages = {
  zh: { [messageId("语言")]: "语言" },
  en: { [messageId("语言")]: "Language" },
};

function LanguageSelector() {
  const { language, t } = useTranslation();
  return (
    <select aria-label={t("语言")} value={language} onChange={() => {}}>
      <option value="zh">简体中文</option>
      <option value="en">English</option>
    </select>
  );
}

function RichSentence() {
  const name = "张三";
  const count = 0;
  return (
    <p>
      <Text>
        你好，<span className="highlight">{name}</span>。当前数字：{count}
      </Text>
    </p>
  );
}

it("places styled values and numbers in the published sentence order", () => {
  const source = "你好，{{name}}。当前数字：{{count}}";
  const html = renderToStaticMarkup(
    <TranslationProvider
      initialLocale="en"
      messages={{
        zh: {},
        en: { [messageId(source)]: "{{count}} changes for {{name}} <today>." },
      }}
    >
      <RichSentence />
    </TranslationProvider>,
  );

  expect(html).toBe(
    '<p>0 changes for <span class="highlight">张三</span> &lt;today&gt;.</p>',
  );
});

it("renders the source when an older translation introduces a numbered tag", () => {
  const source = "词库管理";
  const html = renderToStaticMarkup(
    <TranslationProvider
      initialLocale="en"
      messages={{ zh: {}, en: { [messageId(source)]: "<0>Catalog</0>" } }}
    >
      <Text>词库管理</Text>
    </TranslationProvider>,
  );

  expect(html).toBe(source);
});

it("reorders inline JSX and translates its children using the extracted source", () => {
  const source = "你好，<0>{{name}}</0>！请查看<1>使用指南</1>。";
  const name = "<1>0</1>";
  const html = renderToStaticMarkup(
    <TranslationProvider
      initialLocale="en"
      messages={{
        zh: {},
        en: {
          [messageId(source)]:
            "Read the <1>guide</1>, <0>{{name}}</0> <today>.",
        },
      }}
    >
      <Text>
        你好，<strong>{name}</strong>！请查看
        <a href="/help">使用指南</a>。
      </Text>
    </TranslationProvider>,
  );

  expect(html).toBe(
    'Read the <a href="/help">guide</a>, <strong>&lt;1&gt;0&lt;/1&gt;</strong> &lt;today&gt;.',
  );
});

it("substitutes a direct variable in source and translated sentences", () => {
  const point = 0;
  const source = "Save Point {{point}}";
  const translations = {
    zh: {},
    en: { [messageId(source)]: "{{point}} saved" },
  };
  const sentence = <Text>Save Point {point}</Text>;
  expect(
    renderToStaticMarkup(
      <TranslationProvider initialLocale="zh" messages={translations}>
        {sentence}
      </TranslationProvider>,
    ),
  ).toBe("Save Point 0");
  expect(
    renderToStaticMarkup(
      <TranslationProvider initialLocale="en" messages={translations}>
        {sentence}
      </TranslationProvider>,
    ),
  ).toBe("0 saved");
});

it("uses the published named slot for a single inline element around a variable", () => {
  const name = "Alex";
  const punctuation = "!";
  const html = renderToStaticMarkup(
    <TranslationProvider
      initialLocale="en"
      messages={{
        zh: {},
        en: {
          [messageId("你好，{{name}}")]: "Hello, {{name}}",
          [messageId("{{punctuation}}你好，{{name}}")]:
            "Hello, {{name}}{{punctuation}}",
        },
      }}
    >
      <p>
        <Text>
          你好，<span className="highlight">{name}</span>
        </Text>
      </p>
      <p>
        <Text>
          {punctuation}你好，<span className="highlight">{name}</span>
        </Text>
      </p>
    </TranslationProvider>,
  );

  expect(html).toBe(
    '<p>Hello, <span class="highlight">Alex</span></p><p>Hello, <span class="highlight">Alex</span>!</p>',
  );
});

describe("language preference", () => {
  it.each([
    ["zh", "语言", "简体中文"],
    ["en", "Language", "English"],
  ] as const)(
    "renders %s on the first response",
    async (locale, label, option) => {
      cookies.mockResolvedValue({ get: () => ({ value: locale }) });
      const html = renderToStaticMarkup(
        await RootLayout({
          children: (
            <TranslationProvider initialLocale={locale} messages={messages}>
              <LanguageSelector />
            </TranslationProvider>
          ),
        }),
      );

      expect(html).toContain(`<html lang="${locale}">`);
      expect(html).toContain(`aria-label="${label}"`);
      expect(html).toContain(
        `<option value="${locale}" selected="">${option}</option>`,
      );
    },
  );

  it.each([undefined, "fr"])(
    "defaults to Chinese when the locale cookie is %s",
    async (value) => {
      cookies.mockResolvedValue({
        get: () => (value === undefined ? undefined : { value }),
      });
      const html = renderToStaticMarkup(
        await RootLayout({ children: <p>首页</p> }),
      );

      expect(html).toContain('<html lang="zh">');
      expect(html).not.toContain("<script");
    },
  );
});

describe("catalog layout", () => {
  const referenced = {
    source: "订单",
    meaning: "导航菜单",
    translations: { en: "Orders" },
    archived: false,
    references: [{ file: "src/App.tsx", line: 12, column: 4 }],
  };

  it("exposes a labeled table with the translation state and all columns", () => {
    const id = messageId(referenced.source, referenced.meaning);
    const html = renderToStaticMarkup(
      <CatalogAdmin
        initial={{
          locales,
          editVersion: 1,
          messages: { [id]: referenced },
          revision: {
            version: 1,
            translations: { en: { [id]: "Previous translation" } },
          },
        }}
      />,
    );

    expect(html).toContain('role="table" aria-label="词条列表"');
    expect(html.match(/role="columnheader"/g)).toHaveLength(4);
    expect(html).toContain("导航菜单");
    expect(html).toContain("Orders");
    expect(html).toContain("待发布");
    expect(html).toContain("1 处引用");
    expect(html).toContain('aria-label="编辑 · 订单"');
    expect(html).toContain("发布词库 · 1");
  });

  it("renders only the first page of active messages and shows the total", () => {
    const messages = Object.fromEntries(
      Array.from({ length: 22 }, (_, index) => {
        const source = `示例词条 ${index + 1}`;
        return [
          messageId(source),
          { ...referenced, source, archived: index === 0 },
        ];
      }),
    );
    const html = renderToStaticMarkup(
      <CatalogAdmin
        initial={{ locales, editVersion: 1, messages, revision: undefined }}
      />,
    );

    expect(html.match(/aria-label="编辑 · /g)).toHaveLength(20);
    expect(html).not.toContain("示例词条 1<");
    expect(html).toContain("示例词条 21<");
    expect(html).not.toContain("示例词条 22<");
    expect(html).toContain("第 1–20 条，共 21 条");
    expect(html).toContain('disabled="">上一页</button>');
    expect(html).toContain('aria-controls="catalog-table">下一页</button>');
  });

  it("summarizes all languages including cleared, archived and deleted translations", () => {
    expect(
      publicationChanges({
        locales,
        editVersion: 1,
        messages: {
          a: { ...referenced, translations: { en: "edited", ja: "added" } },
          b: { ...referenced, translations: {} },
          c: { ...referenced, archived: true },
          d: referenced,
        },
        revision: {
          version: 1,
          translations: {
            en: {
              a: "old",
              b: "cleared",
              c: "Orders",
              d: "Orders",
              e: "deleted",
            },
          },
        },
      }),
    ).toEqual([
      {
        code: "en",
        label: "English",
        added: 0,
        changed: 1,
        removed: 3,
        total: 4,
      },
      { code: "ja", label: "ja", added: 1, changed: 0, removed: 0, total: 1 },
    ]);
  });

  it("shows source references and keeps referenced metadata read-only", () => {
    const html = renderToStaticMarkup(
      <MessageEditor
        locale="en"
        label="English"
        selection={{
          id: messageId(referenced.source, referenced.meaning),
          message: referenced,
        }}
        busy={false}
        onSave={vi.fn()}
        onManage={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(html).toContain("src/App.tsx:12:4");
    expect(html.match(/readonly=""/gi)).toHaveLength(2);
    expect(html).toContain(">Orders</textarea>");
    expect(html).toContain(">保存词条</button>");
    expect(html).not.toContain("删除词条");
  });
});
