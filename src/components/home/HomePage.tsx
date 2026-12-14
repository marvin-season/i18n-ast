"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Braces,
  Check,
  Copy,
  GitBranch,
  LibraryBig,
  ScanText,
  Terminal,
} from "lucide-react";
import { msg, Trans, useTranslation } from "@marvin-season/i18n-ast";
import { basePath, sitePath } from "../../lib/site/paths.ts";
import locales from "../../../catalog/locales.json";
import LanguageSelect from "../LanguageSelect.tsx";
import Playground from "./Playground.tsx";

const repo = "https://github.com/marvin-season/i18n-ast";
const guide = repo + "/blob/master/packages/i18n-ast/README.md";
const command = "pnpm add @marvin-season/i18n-ast";
const features = [
  {
    Icon: ScanText,
    title: msg("自动提取词条"),
    detail: msg(
      "在 JSX 中直接写原文。扫描源码时，i18n-ast 会提取文案并记录文件和行号。",
    ),
  },
  {
    Icon: Braces,
    title: msg("保留 JSX 结构"),
    detail: msg(
      "译者可以调整变量、链接和强调文字的顺序，组件的样式和交互保持不变。",
    ),
  },
  {
    Icon: GitBranch,
    title: msg("按版本发布"),
    detail: msg(
      "译文先保存为草稿，核对各语言的变更后一起发布。需要时可以恢复历史版本。",
    ),
  },
];

function Install() {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 2000);
    return () => clearTimeout(timer);
  }, [feedback]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setFeedback(t("已复制"));
    } catch {
      setFeedback(t("请手动复制"));
    }
  }
  return (
    <div className="relative flex min-h-12 min-w-0 items-center gap-2.5 rounded-lg border border-line bg-paper pl-3.5 text-sm">
      <Terminal size={16} className="shrink-0 text-muted" />
      <code className="text-[13px] break-all select-all">{command}</code>
      <button
        type="button"
        onClick={copy}
        className="grid size-11 shrink-0 place-items-center text-muted hover:text-accent"
        aria-label={t("复制命令")}
      >
        {feedback === t("已复制") ? <Check size={16} /> : <Copy size={16} />}
      </button>
      <span
        role="status"
        className="absolute top-full right-0 mt-1.5 text-xs text-accent"
      >
        {feedback}
      </span>
    </div>
  );
}

const cls = String.raw;
const wrap = cls`mx-auto w-full max-w-[1200px] px-5 sm:px-9`;

export default function HomePage() {
  const { t, language } = useTranslation();

  const description = t(
    "在 React 组件里写原文，i18n-ast 自动提取词条。翻译、预览和版本发布，都在词库里完成。",
  );
  const admin = sitePath(language, true);
  return (
    <div className="min-h-dvh overflow-x-clip bg-white [overflow-wrap:anywhere]">
      <title>{t("i18n-ast · React 国际化工具")}</title>
      <meta name="description" content={description} />
      <header className="border-b border-line">
        <nav
          className={
            wrap +
            " flex min-h-17 items-center gap-2 text-sm font-medium sm:min-h-19 sm:gap-6"
          }
        >
          <a
            className="mr-auto flex shrink-0 items-center gap-2 font-mono text-xl font-bold tracking-tight sm:text-2xl"
            href={sitePath(language)}
          >
            <svg
              aria-hidden="true"
              className="size-8 text-accent"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 9 1 16l6 7m18-14 6 7-6 7M16 9v6m-5 7v-3l5-4 5 4v3" />
              <circle cx="16" cy="7" r="2.3" />
              <circle cx="11" cy="24" r="2.3" />
              <circle cx="21" cy="24" r="2.3" />
            </svg>
            i18n-ast
          </a>
          <a href="#playground" className="hidden hover:text-accent md:block">
            {t("在线示例")}
          </a>
          <a href={guide} className="hidden hover:text-accent sm:block">
            {t("文档")}
          </a>
          <a
            href={repo}
            className="hidden items-center gap-1 hover:text-accent sm:flex"
          >
            GitHub <ArrowUpRight size={14} />
          </a>
          <LanguageSelect locales={locales} />
          <a
            href={admin}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-accent-soft px-3 text-center text-accent hover:bg-blue-100 sm:px-4"
          >
            <LibraryBig size={16} className="hidden sm:block" />
            {t("词库管理")}
          </a>
        </nav>
      </header>
      <main className={wrap}>
        <section className="grid items-center gap-6 py-11 sm:py-16 lg:grid-cols-[1fr_0.95fr] lg:gap-0 lg:py-22">
          <div className="relative z-10 min-w-0">
            <h1 className="text-[clamp(2.45rem,6.4vw,4.375rem)] leading-[1.14] font-bold tracking-[-0.045em] text-balance">
              <Trans>
                React 国际化，
                <span className="block text-accent">从原文开始</span>
              </Trans>
            </h1>
            <p className="mt-6 max-w-[29em] text-base leading-relaxed text-pretty text-muted sm:text-lg">
              {description}
            </p>
            <div className="mt-8 flex flex-wrap items-stretch gap-3">
              <a
                className="inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-accent px-5 text-[15px] font-medium text-white hover:bg-accent-hover"
                href={guide}
              >
                {t("快速开始")} <ArrowRight size={18} />
              </a>
              <Install />
            </div>
          </div>
          <div className="mx-auto w-full max-w-md lg:max-w-none">
            <img
              src={basePath + "/globe.png"}
              fetchPriority="high"
              width={1360}
              height={880}
              alt=""
              className="w-full lg:scale-115"
            />
          </div>
        </section>
        <section className="grid gap-8 border-t border-line py-10 sm:py-14 md:grid-cols-3 lg:gap-16">
          {features.map((feature) => (
            <div key={feature.title.$msg}>
              <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
                <feature.Icon size={23} className="shrink-0 text-accent" />
                {t(feature.title)}
              </h2>
              <p className="mt-3 text-[15px] leading-7 text-muted">
                {t(feature.detail)}
              </p>
            </div>
          ))}
        </section>
        <Playground />
        <section className="flex flex-wrap items-center justify-between gap-6 py-12 sm:py-18">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t("试着翻译这个网站")}
            </h2>
            <p className="mt-3 leading-7 text-muted">
              {t(
                "试用词库编辑器，查看每句原文在源码中的位置，修改译文并导出 JSON。",
              )}
            </p>
            <p className="text-sm leading-7 text-muted">
              {t("默认提取为 JSON，需要持久化管理时再接入自己的存储。")}
            </p>
          </div>
          <a
            href={admin}
            className="inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-ink px-5 font-medium text-white hover:bg-accent"
          >
            {t("打开词库")} <ArrowRight size={18} />
          </a>
        </section>
      </main>
      <footer className="border-t border-line">
        <div
          className={
            wrap + " flex flex-wrap items-center gap-6 py-7 text-sm text-muted"
          }
        >
          <span className="mr-auto font-mono font-semibold text-ink">
            i18n-ast
          </span>
          <a className="hover:text-accent" href={guide}>
            {t("文档")}
          </a>
          <a className="hover:text-accent" href={repo}>
            GitHub
          </a>
          <a
            className="hover:text-accent"
            href="https://www.npmjs.com/package/@marvin-season/i18n-ast"
          >
            npm
          </a>
        </div>
      </footer>
    </div>
  );
}
