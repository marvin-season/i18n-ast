"use client";

import { useState } from "react";
import { msg, Trans, useTranslation } from "@marvin-season/i18n-ast";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CodeXml,
  Copy,
  Globe,
  Languages,
  Braces,
  ScanText,
  GitBranch,
  Terminal,
  PencilLine,
} from "lucide-react";
import type { DemoProps } from "./app/DemoPage.tsx";
import { pageHref } from "./navigation.ts";
import { AdminText } from "./admin/text.ts";
import CatalogAdmin from "./admin/CatalogAdmin.tsx";

const extractText = msg(
  "在 JSX 中直接写原文。扫描源码时，i18n-ast 会提取文案并记录文件和行号。",
);
const jsxText = msg(
  "译者可以调整变量、链接和强调文字的顺序，组件的样式和交互保持不变。",
);
const publishText = msg(
  "译文先保存为草稿，核对各语言的变更后一起发布。需要时可以恢复历史版本。",
);
const repo = "https://github.com/marvin-season/i18n-ast";
const install = "pnpm add @marvin-season/i18n-ast";
const cls = String.raw;
const wrap = cls`mx-auto max-w-[1184px] px-5 sm:px-8`;
const greetings: Record<string, string> = {
  zh: "你好！",
  en: "Hello!",
  ja: "こんにちは",
  fr: "Bonjour !",
  ko: "안녕하세요",
};
const pins = [
  cls`top-[23%] left-[24%]`,
  cls`top-[35%] left-[80%]`,
  cls`top-[70%] left-[21%]`,
  cls`top-[76%] left-[71%]`,
];

export default function App(props: DemoProps) {
  const { language, changeLanguage, t } = useTranslation();
  const [copied, setCopied] = useState<boolean>();
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState("");
  const codes = Object.keys(props.localeOptions);
  const visible = codes.slice(0, 4);
  if (!visible.includes(language)) visible[3] = language;

  function select(next: string) {
    void changeLanguage(next);
    document.documentElement.lang = next;
    history.replaceState(null, "", pageHref("/" + next) + location.hash);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(install);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    setTimeout(() => setCopied(undefined), 2000);
  }

  const features = [
    {
      Icon: ScanText,
      title: t("自动提取词条"),
      source: extractText.$msg,
      description: t(extractText),
    },
    {
      Icon: Braces,
      title: t("保留 JSX 结构"),
      source: jsxText.$msg,
      description: t(jsxText),
    },
    {
      Icon: GitBranch,
      title: t("按版本发布"),
      source: publishText.$msg,
      description: t(publishText),
    },
  ];

  return (
    <main
      id="home"
      className="min-h-screen bg-white text-ink [overflow-wrap:anywhere]"
    >
      <header className="border-b border-line">
        <div
          className={
            wrap +
            " flex min-h-17 items-center justify-between gap-3 text-sm font-medium"
          }
        >
          <a className="flex items-center gap-2 text-xl font-bold" href="#home">
            <CodeXml className="text-accent" strokeWidth={2.6} size={30} />
            i18n-ast
          </a>
          <nav className="flex items-center gap-4 sm:gap-7">
            <a
              className="hidden hover:text-accent md:block"
              href="#catalog"
              onClick={() => setAll(true)}
            >
              <Trans>词库管理</Trans>
            </a>
            <a
              className="flex items-center gap-1.5 hover:text-accent"
              aria-label={t("文档")}
              href={repo + "/tree/master/packages/i18n-ast#readme"}
            >
              <BookOpen size={16} />
              <span className="max-sm:sr-only">
                <Trans>文档</Trans>
              </span>
            </a>
            <a
              className="flex items-center gap-1 hover:text-accent max-sm:hidden"
              href={repo}
            >
              GitHub <ArrowUpRight size={16} />
            </a>
            <label className="relative flex items-center gap-2 hover:text-accent">
              <Globe
                size={16}
                className="pointer-events-none absolute left-2.5"
              />
              <select
                aria-label={t("语言")}
                value={language}
                className="h-9 max-w-36 cursor-pointer appearance-none rounded-lg border border-line pr-8 pl-8.5 text-sm"
                onChange={(e) => select(e.target.value)}
              >
                {codes.map((code) => (
                  <option value={code} key={code}>
                    {props.localeOptions[code].label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-2.5"
              />
            </label>
          </nav>
        </div>
      </header>
      <section
        className={
          wrap +
          " grid items-center gap-4 pt-9 pb-5 md:grid-cols-[46%_54%] md:gap-0 md:py-9 lg:py-10"
        }
      >
        <div className="relative z-10 min-w-0">
          <h1 className="text-6xl leading-none font-bold sm:text-7xl lg:text-[88px]">
            i18n<span className="text-accent">-</span>ast
          </h1>
          <p className="mt-5 text-xl font-semibold text-balance sm:text-2xl lg:text-[28px]">
            <Trans>React 国际化，从原文开始</Trans>
          </p>
          <p className="mt-3 max-w-md text-base leading-7 text-pretty text-muted sm:text-lg">
            <Trans>
              用熟悉的 JSX 写组件，自动提取词条，在页面上完成翻译和发布。
            </Trans>
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              onClick={copy}
              title={t("复制命令")}
              className="relative flex min-h-12 items-center gap-2 rounded-lg bg-ink px-3 font-mono text-xs text-white hover:bg-black sm:gap-3 sm:px-4 sm:text-sm"
            >
              <Terminal size={17} className="shrink-0 text-blue-300" />
              <code className="select-all">{install}</code>
              {copied ? (
                <Check size={16} />
              ) : (
                <Copy size={16} className="shrink-0" />
              )}
              <span
                className="absolute top-full left-0 pt-1 text-xs text-ink"
                role="status"
              >
                {copied === undefined
                  ? ""
                  : copied
                    ? t("已复制")
                    : t("请手动复制")}
              </span>
            </button>
            <a
              className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-accent hover:underline"
              href="#catalog"
              onClick={() => setAll(false)}
            >
              <PencilLine size={16} />
              <Trans>翻译本页</Trans>
            </a>
          </div>
        </div>
        <nav
          aria-label={t("语言")}
          className="relative mx-auto aspect-[680/440] w-full max-w-[420px] bg-[url(./globe.png)] bg-contain bg-center bg-no-repeat md:max-w-none"
        >
          {visible.map((code, i) => (
            <a
              key={code}
              lang={code}
              hrefLang={code}
              href={pageHref("/" + code)}
              title={props.localeOptions[code].label}
              aria-current={language === code ? "page" : undefined}
              className={
                pins[i] +
                " absolute flex min-h-9 max-w-[34%] -translate-x-1/2 -translate-y-1/2 items-center rounded-lg border border-blue-100 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-accent shadow-[0_4px_14px_#153dba18] hover:border-accent aria-[current=page]:border-accent aria-[current=page]:bg-accent aria-[current=page]:text-white lg:min-h-11 lg:px-4 lg:text-base"
              }
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                select(code);
              }}
            >
              {greetings[code] ?? props.localeOptions[code].label}
            </a>
          ))}
        </nav>
      </section>
      <div className="border-y border-line bg-paper">
        <div
          className={
            wrap +
            " grid gap-7 py-8 md:grid-cols-3 md:gap-10 lg:gap-16 lg:py-10"
          }
        >
          {features.map(({ Icon, title, source, description }) => (
            <article key={source} className="group">
              <h2 className="flex items-center gap-2.5 text-lg font-semibold">
                <Icon size={22} className="shrink-0 text-accent" />
                {title}
                <button
                  title={t("编辑词条")}
                  aria-label={t("编辑词条") + " · " + title}
                  className="grid size-8 shrink-0 place-items-center rounded text-muted hover:text-accent pointer-fine:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  onClick={() => {
                    setAll(false);
                    setEditing(source);
                  }}
                >
                  <PencilLine size={15} />
                </button>
              </h2>
              <p className="mt-2 text-[15px] leading-6 text-muted">
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
      <AdminText.Provider value={t}>
        <CatalogAdmin
          initial={{
            locales: props.localeOptions,
            editVersion: 0,
            messages: {},
            revision: undefined,
          }}
          home={{
            ...props,
            language,
            all,
            setAll,
            editing,
            clear: () => setEditing(""),
          }}
        />
      </AdminText.Provider>
      <footer
        className={
          wrap +
          " flex items-center justify-between border-t border-line py-6 text-sm text-muted"
        }
      >
        <a className="flex items-center gap-2" href="#home">
          <Languages size={17} />
          i18n-ast
        </a>
        <a className="flex items-center gap-1 hover:text-accent" href={repo}>
          GitHub <ArrowUpRight size={16} />
        </a>
      </footer>
    </main>
  );
}
