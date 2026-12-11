import { runInNewContext } from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CatalogAdmin from "../src/admin/CatalogAdmin.tsx";
import MessageEditor from "../src/admin/MessageEditor.tsx";
import RootLayout from "../src/app/layout.tsx";
import { useTranslation } from "../src/i18n/index.ts";
import TranslationProvider from "../src/i18n/TranslationProvider.tsx";
import { localeCookieName } from "../src/i18n/locale-preference.ts";
import { messageId } from "../src/i18n/message.ts";

const { cookies } = vi.hoisted(() => ({ cookies: vi.fn() }));
vi.mock("next/headers", () => ({ cookies }));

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
  const { t } = useTranslation();
  return (
    <p>
      {t("你好，{{name}}。当前数字：{{count}}", {
        name: <span className="highlight">张三</span>,
        count: 0,
      })}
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
      expect(html).not.toContain("localStorage.getItem");
    },
  );

  it.each([true, false])(
    "migrates legacy English when cookies are accepted: %s",
    async (allowed) => {
      cookies.mockResolvedValue({ get: () => undefined });
      const html = renderToStaticMarkup(
        await RootLayout({ children: <p>首页</p> }),
      );
      const head = html.split("<body>")[0];
      const script = head.match(/<script>([\s\S]*?)<\/script>/)?.[1];
      expect(script).toBeDefined();
      expect(head).toContain('<style id="locale-migration-style"></style>');

      let cookie = "";
      const insertRule = vi.fn();
      const document = {
        documentElement: { lang: "zh" },
        getElementById: vi.fn(() => ({ sheet: { insertRule } })),
        get cookie() {
          return cookie;
        },
        set cookie(value: string) {
          if (allowed) cookie = value.split(";")[0];
        },
      };
      const getItem = vi.fn(() => "en");
      const removeItem = vi.fn();
      const reload = vi.fn(() =>
        expect(insertRule).toHaveBeenCalledWith("html { visibility: hidden; }"),
      );
      runInNewContext(script!, {
        document,
        localStorage: { getItem, removeItem },
        location: { pathname: "/", reload },
      });

      expect(getItem).toHaveBeenCalledWith(localeCookieName);
      expect(cookie).toBe(allowed ? `${localeCookieName}=en` : "");
      expect(removeItem).toHaveBeenCalledTimes(Number(allowed));
      expect(reload).toHaveBeenCalledTimes(Number(allowed));
      expect(insertRule).toHaveBeenCalledTimes(Number(allowed));
      expect(document.documentElement).toEqual({ lang: "zh" });
    },
  );
});

describe("catalog layout", () => {
  const referenced = {
    source: "订单",
    meaning: "导航菜单",
    en: "Orders",
    archived: false,
    references: [{ file: "src/App.tsx", line: 12, column: 4 }],
  };

  it("exposes a labeled table with the translation state and all columns", () => {
    const id = messageId(referenced.source, referenced.meaning);
    const html = renderToStaticMarkup(
      <CatalogAdmin
        initial={{
          editVersion: 1,
          messages: { [id]: referenced },
          revision: { version: 1, en: { [id]: "Previous translation" } },
        }}
      />,
    );

    expect(html).toContain('role="table" aria-label="词条列表"');
    expect(html.match(/role="columnheader"/g)).toHaveLength(4);
    expect(html).toContain("导航菜单");
    expect(html).toContain("Orders");
    expect(html).toContain("待发布");
    expect(html).toContain("1 处引用");
    expect(html).toContain(">编辑</button>");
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
        initial={{ editVersion: 1, messages, revision: undefined }}
      />,
    );

    expect(html.match(/>编辑<\/button>/g)).toHaveLength(20);
    expect(html).not.toContain("示例词条 1<");
    expect(html).toContain("示例词条 21<");
    expect(html).not.toContain("示例词条 22<");
    expect(html).toContain("第 1–20 条，共 21 条");
    expect(html).toContain('disabled="">上一页</button>');
    expect(html).toContain('aria-controls="catalog-table">下一页</button>');
  });

  it("shows source references and keeps referenced metadata read-only", () => {
    const html = renderToStaticMarkup(
      <MessageEditor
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
