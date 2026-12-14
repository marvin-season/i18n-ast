import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CodeXml,
  Copy,
  Globe,
  Terminal,
} from "lucide-react";
import { msg, Trans, useTranslation } from "@marvin-season/i18n-ast";
import type { DemoProps } from "../../lib/demo.ts";
import Link, { useRouter } from "../../lib/navigation.tsx";
import CodeSample from "./CodeSample.tsx";
import FeatureStory from "./FeatureStory.tsx";

const lede = msg("用熟悉的 JSX 写组件，自动提取词条，在页面上完成翻译和发布。");
const pitch = msg(
  "页面上的每句中文都是原文。管理页里保存的译文，要发布之后才会出现在这里。示例把词库放在浏览器的 IndexedDB 里，你的项目可以换成自己的存储。",
);
const repo = "https://github.com/marvin-season/i18n-ast";
const install = "pnpm add @marvin-season/i18n-ast";
const cls = String.raw;
const wrap = cls`mx-auto max-w-[1184px] px-5 sm:px-8`;
const navLink = cls`text-sm font-medium hover:text-accent`;

export default function HomePage(props: DemoProps) {
  const version = props.revision;
  const router = useRouter();
  const { language, changeLanguage, t } = useTranslation();
  const [copied, setCopied] = useState<boolean>();
  const codes = Object.keys(props.localeOptions);

  useEffect(() => {
    if (location.hash !== "#catalog") return;
    router.replace("/" + language + "/admin");
  }, [language, router]);

  function select(next: string) {
    void changeLanguage(next);
    document.documentElement.lang = next;
    router.replace(
      location.hash === "#catalog"
        ? "/" + next + "/admin"
        : "/" + next + location.hash,
    );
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

  return (
    <main id="home" className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div
          className={
            wrap +
            " flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2"
          }
        >
          <a className="flex items-center gap-2 text-lg font-bold" href="#home">
            <CodeXml className="text-accent" strokeWidth={2.6} size={26} />
            i18n-ast
          </a>
          <nav className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 sm:gap-x-5">
            <a className={navLink + " max-md:hidden"} href="#features">
              <Trans>特性</Trans>
            </a>
            <a className={navLink + " max-sm:hidden"} href="#code">
              <Trans>代码</Trans>
            </a>
            <a className={navLink + " max-lg:hidden"} href="#examples">
              <Trans>示例</Trans>
            </a>
            <a
              className={navLink + " hidden items-center gap-1.5 sm:flex"}
              href={repo + "/tree/master/packages/i18n-ast#readme"}
            >
              <BookOpen size={16} />
              <Trans>文档</Trans>
            </a>
            <Link
              href={"/" + language + "/admin"}
              className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-accent hover:underline"
            >
              <Trans>词库管理</Trans>
              <ArrowUpRight size={16} />
            </Link>
            <label className="relative flex items-center">
              <Globe
                size={16}
                className="pointer-events-none absolute left-2.5"
              />
              <select
                aria-label={t("语言")}
                value={language}
                className="h-9 max-w-36 cursor-pointer appearance-none rounded-lg border border-line bg-white pr-8 pl-8.5 text-sm"
                onChange={(event) => select(event.target.value)}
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
          " grid items-end gap-10 py-14 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:gap-16 md:py-20"
        }
      >
        <div className="min-w-0">
          <h1 className="max-w-xl text-4xl leading-tight font-semibold text-balance sm:text-5xl lg:text-6xl">
            <Trans>React 国际化，从原文开始</Trans>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-pretty text-muted">
            {t(lede)}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={() => void copy()}
              title={t("复制命令")}
              className="relative flex min-h-12 max-w-full items-center gap-2 overflow-x-auto rounded-lg bg-ink px-3 font-mono text-xs text-white hover:bg-black sm:gap-3 sm:px-4 sm:text-sm"
            >
              <Terminal size={17} className="shrink-0 text-blue-200" />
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
            <Link
              href={"/" + language + "/admin"}
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium hover:text-accent"
            >
              <Trans>打开词库</Trans>
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
        <aside className="border border-line border-t-accent border-t-2 bg-white p-5 sm:p-6">
          <p className="font-mono text-xs text-muted">
            <Trans>原文</Trans>
            <span className="mx-2 text-line">/</span>
            zh
          </p>
          <p lang="zh" className="mt-3 text-lg leading-8 font-medium">
            {lede.$msg}
          </p>
          {language !== "zh" && t(lede) !== lede.$msg && (
            <div key={language} className="motion-safe:animate-rise">
              <p className="mt-6 font-mono text-xs text-accent">
                {props.localeOptions[language]?.label ?? language}
              </p>
              <p
                className="mt-3 text-lg leading-8"
                lang={language}
                aria-live="polite"
              >
                {t(lede)}
              </p>
            </div>
          )}
          <nav
            aria-label={t("语言")}
            className="mt-6 flex flex-wrap gap-x-4 gap-y-2"
          >
            {codes.map((code) => (
              <Link
                key={code}
                lang={code}
                hrefLang={code}
                href={"/" + code}
                aria-current={language === code ? "page" : undefined}
                className="inline-flex min-h-10 items-center text-sm text-muted hover:text-accent aria-[current=page]:font-medium aria-[current=page]:text-accent"
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  select(code);
                }}
              >
                {props.localeOptions[code].label}
              </Link>
            ))}
          </nav>
        </aside>
      </section>
      <FeatureStory />
      <CodeSample />
      <section id="examples" className="scroll-mt-20 border-t border-line">
        <div
          className={
            wrap + " grid gap-10 py-16 md:grid-cols-2 md:gap-16 lg:py-20"
          }
        >
          <div>
            <h2 className="text-3xl leading-snug font-semibold text-balance sm:text-4xl">
              <Trans>这个官网就是用它做的</Trans>
            </h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted">
              {t(pitch)}
            </p>
          </div>
          <div>
            <p className="text-base leading-7">
              <Trans>购物车和会议页读的是同一份词库。</Trans>
            </p>
            <Link
              href={"/" + language + "/examples/cart"}
              className="mt-4 flex items-center justify-between border-b border-line py-4 text-lg font-medium hover:text-accent"
            >
              <Trans>购物车</Trans>
              <ArrowUpRight size={18} />
            </Link>
            <Link
              href={"/" + language + "/examples/meeting"}
              className="flex items-center justify-between border-b border-line py-4 text-lg font-medium hover:text-accent"
            >
              <Trans>会议时间</Trans>
              <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
      </section>
      <footer className="border-t border-line">
        <div
          className={
            wrap +
            " flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-muted"
          }
        >
          <a className="font-medium text-ink" href="#home">
            i18n-ast
          </a>
          <p>
            <Trans>词库版本 v{version}</Trans>
          </p>
          <a
            className="inline-flex items-center gap-1 hover:text-accent"
            href={repo}
          >
            GitHub <ArrowUpRight size={16} />
          </a>
        </div>
      </footer>
    </main>
  );
}
