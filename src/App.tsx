"use client";

import { useEffect, useState } from "react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";
import {
  ArrowDown,
  ArrowUpRight,
  Braces,
  Check,
  Copy,
  FileCode2,
  Globe2,
  Pencil,
  ScanLine,
  Upload,
} from "lucide-react";
import Link, { useRouter } from "./navigation.ts";
import type { DemoProps } from "./app/DemoPage.tsx";
import CatalogAdmin from "./admin/CatalogAdmin.tsx";
import { AdminText } from "./admin/text.ts";
import { headline } from "./admin/home-scope.ts";

const repo = "https://github.com/marvin-season/i18n-ast";
const docs = repo + "/tree/master/packages/i18n-ast#readme";
const install = "pnpm add @marvin-season/i18n-ast";

function Headline() {
  return <Trans>用原文写 React</Trans>;
}

function InstallCommand() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<"copied" | "failed">();
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(undefined), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  return (
    <div className="mt-6">
      <button
        type="button"
        className="inline-flex max-w-full items-center gap-3 rounded-lg border border-line bg-white/60 px-3.5 py-2.5 text-left text-sm text-ink hover:border-accent hover:text-accent"
        aria-label={t("复制命令")}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(install);
            setStatus("copied");
          } catch {
            setStatus("failed");
          }
        }}
      >
        <span aria-hidden="true" className="font-mono text-accent">
          $
        </span>
        <code className="min-w-0 text-[0.78rem] [overflow-wrap:anywhere] sm:text-sm">
          {install}
        </code>
        {status === "copied" ? (
          <Check size={15} className="shrink-0" />
        ) : (
          <Copy size={15} className="shrink-0 text-muted" />
        )}
      </button>
      <p aria-live="polite" className="mt-1 min-h-5 text-xs text-muted">
        {status === "copied" && <Trans>已复制</Trans>}
        {status === "failed" && <Trans>请手动复制</Trans>}
      </p>
    </div>
  );
}

export default function App({
  revision,
  localeOptions,
  onPublication,
  initialCatalog,
}: DemoProps) {
  const { language, t } = useTranslation();
  const router = useRouter();
  const languages = Object.entries(localeOptions);
  useEffect(() => {
    if (window.location.hash === "#catalog") {
      document.getElementById("catalog")?.scrollIntoView();
    }
  }, []);

  return (
    <div
      id="top"
      className="site min-h-dvh bg-paper text-ink [overflow-wrap:anywhere]"
    >
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-3.5 sm:px-8">
          <a href="#top" className="inline-flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg bg-accent text-white">
              <Braces size={21} strokeWidth={2.1} />
            </span>
            <span className="font-mono text-lg font-bold tracking-tight">
              i18n-ast
            </span>
          </a>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-muted sm:gap-x-7">
            <a
              className="hidden hover:text-accent sm:inline-flex"
              href="#catalog"
            >
              <Trans>翻译工作台</Trans>
            </a>
            <a className="hover:text-accent" href={docs}>
              <Trans>文档</Trans>
            </a>
            <a
              className="inline-flex items-center gap-1 hover:text-accent"
              href={repo}
            >
              GitHub <ArrowUpRight size={14} />
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid items-center gap-8 pt-11 pb-10 sm:pt-16 sm:pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-16 lg:pt-20 lg:pb-14">
          <div className="min-w-0">
            <p className="mb-4 inline-flex items-center gap-2 font-mono text-xs font-medium text-accent">
              <span
                className="size-1.5 rounded-full bg-accent"
                aria-hidden="true"
              />
              <Trans>React 国际化 SDK</Trans>
            </p>
            <h1 className="max-w-xl text-[clamp(3rem,6.1vw,5.25rem)] leading-[1.04] font-bold tracking-[-0.055em] text-balance">
              <Headline />
            </h1>
            <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-muted sm:text-lg">
              <Trans>
                在 JSX
                里写原文，从源码提取词条，再编辑和发布译文。这个官网就用同一套流程维护。
              </Trans>
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href="#catalog"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <Trans>试着翻译这一页</Trans>
                <ArrowDown size={16} />
              </a>
            </div>
            <InstallCommand />
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_32px_#25164d0c]">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#272035] px-5 py-3 text-xs text-[#e7dcfc] sm:px-6">
              <span className="inline-flex items-center gap-2 font-mono">
                <FileCode2 size={15} /> App.tsx
              </span>
              <span className="text-[#c7b5e1]">
                <Trans>首页标题的源码</Trans>
              </span>
            </div>
            <pre className="overflow-x-auto border-t border-white/10 bg-[#272035] px-5 py-6 text-[0.8rem] text-white sm:px-6 sm:text-sm">
              <code>
                <span className="text-[#c7aeff]">{"<Trans>"}</span>
                {headline}
                <span className="text-[#c7aeff]">{"</Trans>"}</span>
              </code>
            </pre>
            <div className="bg-accent-soft/65 px-5 py-5 sm:px-6 sm:py-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-accent">
                <span className="inline-flex items-center gap-1.5">
                  <ArrowDown size={14} />
                  <Trans>渲染结果</Trans>
                </span>
                <span className="font-mono">
                  {language} · v{revision}
                </span>
              </div>
              <p className="mt-3 text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
                <Headline />
              </p>
            </div>
            <nav
              aria-label={t("页面语言")}
              className="flex flex-wrap items-center gap-1.5 border-t border-line px-4 py-3 sm:px-5"
            >
              <Globe2 size={16} className="mr-1 shrink-0 text-muted" />
              {languages.map(([code, { label }]) => (
                <Link
                  key={code}
                  href={"/" + code}
                  lang={code}
                  hrefLang={code}
                  aria-current={code === language ? "page" : undefined}
                  className="rounded-md px-2 py-1.5 text-xs font-medium text-muted hover:bg-paper hover:text-accent aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </section>

        <AdminText.Provider value={t}>
          <CatalogAdmin
            initial={
              initialCatalog ?? {
                locales: localeOptions,
                messages: {},
                editVersion: 0,
                revision: undefined,
              }
            }
            language={language}
            onPublication={onPublication ?? (() => router.refresh())}
          />
        </AdminText.Provider>

        <section className="border-t border-line py-10 sm:py-13">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              <Trans>接入你的项目</Trans>
            </h2>
            <a
              href={docs}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
            >
              <Trans>阅读接入指南</Trans> <ArrowUpRight size={15} />
            </a>
          </div>
          <ol className="mt-6 grid gap-5 sm:grid-cols-3 sm:gap-6">
            <li className="border-t border-line pt-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <ScanLine size={17} className="text-accent" />
                <Trans>提取原文</Trans>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                <Trans>扫描 JSX 中的文案，记录每条原文的源码位置。</Trans>
              </p>
            </li>
            <li className="border-t border-line pt-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Pencil size={17} className="text-accent" />
                <Trans>编辑译文</Trans>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                <Trans>按语种填写译文，保存草稿后核对发布差异。</Trans>
              </p>
            </li>
            <li className="border-t border-line pt-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Upload size={17} className="text-accent" />
                <Trans>发布版本</Trans>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                <Trans>
                  发布后由 React 读取对应语种的译文，缺译时回退到原文。
                </Trans>
              </p>
            </li>
          </ol>
        </section>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-sm text-muted sm:px-8">
          <a
            href="#top"
            className="font-mono font-semibold text-ink hover:text-accent"
          >
            i18n-ast
          </a>
          <a
            href="https://www.npmjs.com/package/@marvin-season/i18n-ast"
            className="inline-flex items-center gap-1 hover:text-accent"
          >
            npm <ArrowUpRight size={14} />
          </a>
        </div>
      </footer>
    </div>
  );
}
