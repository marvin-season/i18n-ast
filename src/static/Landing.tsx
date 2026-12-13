import { useState } from "react";
import { ArrowRight, Copy, Check, Languages, ArrowUpRight } from "lucide-react";
import { TranslationProvider, useTranslation } from "@marvin-season/i18n-ast";
import { messageId } from "@marvin-season/i18n-ast/core";
import TypeField from "./TypeField.tsx";

const repo = "https://github.com/marvin-season/i18n-ast";
const install = "pnpm add @marvin-season/i18n-ast";
const id = messageId("加入购物车", "");
const messages = {
  zh: { [id]: "加入购物车" },
  en: { [id]: "Add to cart" },
  ja: { [id]: "カートに追加" },
  fr: { [id]: "Ajouter au panier" },
};

function Sample() {
  const { t, language } = useTranslation();
  return (
    <output lang={language} className="text-2xl font-semibold text-emerald-800">
      {t("加入购物车")}
    </output>
  );
}

export default function Landing() {
  const [locale, setLocale] = useState("en");
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(install);
      setStatus("已复制");
    } catch {
      setStatus("请手动复制命令");
    }
    window.setTimeout(() => setStatus(""), 2200);
  }
  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-8">
        <a
          href="./"
          className="flex items-center gap-2 font-mono text-lg font-bold"
        >
          <Languages className="text-accent" />
          i18n-ast
        </a>
        <nav className="flex gap-4 text-sm font-medium sm:gap-7">
          <a
            href={repo + "/tree/master/packages/i18n-ast#readme"}
            className="hover:text-accent"
          >
            文档
          </a>
          <a href="?page=/admin" className="hover:text-accent">
            词库管理
          </a>
          <a href={repo} className="flex items-center hover:text-accent">
            GitHub
            <ArrowUpRight size={15} />
          </a>
        </nav>
      </header>
      <main>
        <section className="relative isolate overflow-hidden border-y border-line bg-[#f5f9f7] px-4 pt-12 pb-24 text-center md:py-20">
          <TypeField />
          <div className="relative mx-auto max-w-md">
            <p className="font-mono text-sm font-semibold text-emerald-800">
              React 国际化工具
            </p>
            <h1 className="mt-4 font-mono text-5xl font-bold text-accent sm:text-7xl">
              i18n-ast
            </h1>
            <p className="mt-6 text-xl font-semibold sm:text-2xl">
              直接写原文，自动提取词条
            </p>
            <p className="mt-3 text-sm leading-6 text-muted sm:text-base">
              从 JSX、函数调用和 JSON 中识别文案，
              <br />
              在词库里编辑、预览和发布多语言版本。
            </p>
            <div className="mt-7 flex justify-center gap-3 text-sm font-semibold">
              <a
                className="flex items-center gap-2 rounded-lg bg-accent px-5 py-3 text-white hover:bg-accent-hover"
                href="?page=/zh"
              >
                在线演示
                <ArrowRight size={16} />
              </a>
              <a
                className="rounded-lg border border-line bg-white px-5 py-3 hover:text-accent"
                href="?page=/admin"
              >
                打开词库
              </a>
            </div>
            <p className="mt-4 text-xs text-muted">
              免登录 · 词库仅保存在当前浏览器
            </p>
          </div>
        </section>
        <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
          <h2 className="text-2xl font-semibold">同一行代码，切换四种语言</h2>
          <div className="mt-6 grid items-center gap-6 border-y border-line py-7 md:grid-cols-2">
            <code className="font-mono text-lg text-accent">
              {'t("加入购物车")'}
            </code>
            <div className="flex flex-col items-start gap-4">
              <div className="flex flex-wrap gap-1">
                {Object.keys(messages).map((code) => (
                  <button
                    key={code}
                    aria-pressed={locale === code}
                    onClick={() => setLocale(code)}
                    className="rounded px-3 py-2 font-mono text-sm uppercase hover:bg-paper aria-pressed:bg-accent-soft aria-pressed:text-accent"
                  >
                    {code}
                  </button>
                ))}
              </div>
              <TranslationProvider initialLocale={locale} messages={messages}>
                <Sample />
              </TranslationProvider>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold">接入 React 项目</h2>
            <a
              className="flex items-center gap-2 text-sm text-accent"
              href={repo + "/tree/master/packages/i18n-ast#readme"}
            >
              阅读接入文档
              <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="mt-5 flex items-center justify-between gap-2 rounded-lg bg-ink p-4 text-white">
            <code className="break-all text-sm">{install}</code>
            <button
              onClick={copy}
              title="复制安装命令"
              aria-label="复制安装命令"
              className="flex shrink-0 items-center gap-2 p-2 text-xs"
            >
              <span role="status">{status}</span>
              {status === "已复制" ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
