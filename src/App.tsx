"use client";

import { pageHref } from "./navigation.ts";
import TypeField from "./static/TypeField.tsx";
import {
  ArrowDown,
  Check,
  Copy,
  Languages,
  BookOpen,
  CodeXml,
  ShoppingCart,
  CalendarClock,
} from "lucide-react";
import CatalogAdmin from "./admin/CatalogAdmin.tsx";
import { CatalogRequest } from "./admin/request.ts";
import type { CatalogView } from "@marvin-season/i18n-ast/admin";

import { useState, useEffect, useContext } from "react";
import { msg, Trans, useTranslation } from "@marvin-season/i18n-ast";
import type { LocaleOptions } from "@marvin-season/i18n-ast/admin";
import orders from "./orders.json";

const menuLabel = msg("订单", { meaning: "导航菜单" });
const productLabel = msg("订单", { meaning: "商品列表" });
const orderCount = msg("共 {{count}} 笔订单");
const repo = "https://github.com/marvin-season/i18n-ast";
const install = "pnpm add @marvin-season/i18n-ast";

export default function App({
  revision,
  localeOptions,
}: {
  revision: number;
  localeOptions: LocaleOptions;
}) {
  const { language, t } = useTranslation();
  const [count, setCount] = useState(0);
  const name = <Trans>张三</Trans>;
  const request = useContext(CatalogRequest);
  const [catalog, setCatalog] = useState<CatalogView>();
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState("");
  useEffect(() => {
    let active = true;
    request(
      "/api/catalog?locale=" +
        encodeURIComponent(
          language === "zh"
            ? (Object.keys(localeOptions).find((code) => code !== "zh") ?? "")
            : language,
        ),
      { cache: "no-store" },
    )
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [request, language, localeOptions]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(install);
      setCopied(t("已复制"));
    } catch {
      setCopied(t("请手动复制"));
    }
    setTimeout(() => setCopied(""), 2000);
  }

  return (
    <main className="min-h-screen bg-[#fafaf6] text-[#152b25] [overflow-wrap:anywhere]">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-8">
        <a
          href="#demo"
          className="flex items-center gap-2 font-mono text-lg font-bold"
        >
          <Languages className="text-emerald-700" />
          i18n-ast
        </a>
        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium sm:gap-7">
          <a
            className="flex items-center gap-1 hover:underline"
            href={repo + "/tree/master/packages/i18n-ast#readme"}
          >
            <BookOpen size={16} />
            <Trans>文档</Trans>
          </a>
          <a href={repo} className="flex items-center gap-1 hover:underline">
            <CodeXml size={16} /> GitHub
          </a>
          <a
            href="#catalog"
            className="flex items-center gap-1 text-emerald-800 hover:underline"
          >
            <Trans>词库管理</Trans>
            <ArrowDown size={15} />
          </a>
        </nav>
      </header>
      <section
        id="demo"
        className="relative isolate border-y border-black/10 py-9 pb-20 text-center md:py-16"
      >
        <TypeField />
        <div className="relative mx-auto max-w-md px-4">
          <nav
            aria-label={t("语言")}
            className="flex flex-wrap justify-center gap-1 font-mono text-sm"
          >
            {Object.entries(localeOptions).map(([code, { label }]) => (
              <a
                key={code}
                href={pageHref("/" + code)}
                hrefLang={code}
                lang={code}
                title={label}
                aria-current={code === language ? "page" : undefined}
                className="border-b-2 border-transparent px-3 py-2 uppercase hover:border-emerald-600 aria-[current=page]:border-emerald-700 aria-[current=page]:font-bold aria-[current=page]:text-emerald-800"
              >
                {code}
              </a>
            ))}
          </nav>
          <h1 className="my-5 font-mono text-6xl font-black sm:text-8xl">
            i18n<span className="text-orange-600">-</span>ast
          </h1>
          <h2 className="text-2xl font-bold text-balance text-emerald-800 sm:text-3xl">
            <Trans>用原文写 React</Trans>
          </h2>
          <p className="mt-3 min-h-12 text-balance leading-6 text-stone-600">
            <Trans>从 JSX 自动提取词条，在浏览器里编辑、预览和发布译文。</Trans>
          </p>
          <button
            type="button"
            title={t("复制命令")}
            onClick={copy}
            className="mt-6 inline-flex max-w-full items-center gap-3 rounded-lg bg-[#152b25] px-4 py-3 text-left text-xs text-white hover:bg-emerald-900 sm:text-sm"
          >
            <code className="select-all">{install}</code>
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
          <div role="status" className="h-6 text-sm">
            {copied}
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <details className="group py-4">
          <summary className="flex cursor-pointer flex-wrap items-center gap-3 font-semibold">
            <span className="text-2xl text-orange-700 group-open:rotate-45">
              +
            </span>
            <Trans>更多示例</Trans>
            <select
              aria-label={t("语言")}
              value={language}
              onChange={(e) =>
                window.location.assign(pageHref("/" + e.target.value))
              }
              className="ml-auto max-w-40 bg-transparent py-2 text-sm"
            >
              {Object.entries(localeOptions).map(([code, { label }]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
            <span className="font-mono text-xs">v{revision}</span>
          </summary>
          <h2 className="mt-4 font-semibold">
            <Trans>国际化演示</Trans>
          </h2>
          <nav className="mt-4 flex gap-6 text-sm text-accent">
            <a
              className="flex items-center gap-2"
              href={pageHref("/" + language + "/examples/cart")}
            >
              <ShoppingCart size={16} />
              <Trans>购物车</Trans>
            </a>
            <a
              className="flex items-center gap-2"
              href={pageHref("/" + language + "/examples/meeting")}
            >
              <CalendarClock size={16} />
              <Trans>会议时间</Trans>
            </a>
          </nav>
          <section className="mt-6 grid gap-8 rounded-2xl border border-line bg-white px-5 py-8 shadow-xs sm:mt-10 sm:px-9 sm:py-12 md:grid-cols-[minmax(0,1fr)_minmax(13rem,28%)] md:items-end">
            <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl [overflow-wrap:anywhere] leading-[1.12] text-balance lg:text-6xl">
              <Trans>
                你好，
                <span className="bg-linear-to-r from-blue-700 to-violet-700 bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">
                  {name}
                </span>
              </Trans>
            </h2>
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
              <p
                className="text-sm text-muted w-full tabular-nums pb-1"
                aria-live="polite"
              >
                <Trans>
                  当前数字：
                  <strong className="text-base font-semibold text-accent">
                    {count}
                  </strong>
                </Trans>
              </p>
              <button
                className="rounded-lg border border-line bg-white px-3 py-2 text-sm hover:bg-paper flex-1 min-h-10 font-medium"
                onClick={() => setCount(count - 1)}
              >
                <Trans>减少</Trans>
              </button>
              <button
                className="rounded-lg bg-accent px-3 py-2 text-sm text-white hover:bg-accent-hover flex-1 min-h-10 font-medium"
                onClick={() => setCount(count + 1)}
              >
                <Trans>增加</Trans>
              </button>
            </div>
          </section>
          <section className="mt-4 grid overflow-hidden rounded-xl border border-line bg-white text-sm sm:grid-cols-2">
            <div className="min-w-0 px-5 py-4 sm:px-6 sm:py-5">
              <p className="text-muted">
                <Trans>导航菜单</Trans>
              </p>
              <p className="mt-1 font-medium text-base [overflow-wrap:anywhere]">
                {t(menuLabel)}
              </p>
            </div>
            <div className="min-w-0 border-t border-line px-5 py-4 sm:border-t-0 sm:border-l sm:px-6 sm:py-5">
              <p className="text-muted">
                <Trans>商品列表</Trans>
              </p>
              <p className="mt-1 font-medium text-base [overflow-wrap:anywhere]">
                {t(productLabel)}
              </p>
            </div>
          </section>
          <DemoExamples locale={localeOptions[language].formatLocale} />
        </details>
      </div>
      <div id="catalog" className="border-t border-line bg-paper text-ink">
        {catalog ? (
          <CatalogAdmin initial={catalog} embedded initialLocale={language} />
        ) : (
          <p role="status" className="p-8 text-center">
            {failed ? (
              <button onClick={() => location.reload()}>
                词库加载失败，点击重试
              </button>
            ) : (
              "…"
            )}
          </p>
        )}
      </div>
    </main>
  );
}

function DemoExamples({ locale }: { locale: string }) {
  const { t } = useTranslation();
  const [displayName, setDisplayName] = useState("");
  const name = displayName.trim() || <Trans>访客</Trans>;
  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const currencyFormat = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "CNY",
  });
  const command = (
    <code className="rounded bg-paper px-1.5 py-0.5 text-ink">
      pnpm i18n:sync
    </code>
  );
  const catalog = (
    <a href="#catalog" className="text-accent underline underline-offset-2">
      <Trans>词库管理</Trans>
    </a>
  );

  return (
    <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className="min-w-0 rounded-xl border border-line bg-white px-5 py-4 sm:px-6 sm:py-5">
        <h2 className="text-base font-semibold">
          <Trans>称呼预览</Trans>
        </h2>
        <label
          htmlFor="demo-display-name"
          className="mt-3 block text-sm text-muted"
        >
          <Trans>显示名称</Trans>
        </label>
        <input
          id="demo-display-name"
          type="text"
          value={displayName}
          maxLength={40}
          placeholder={t("输入你的名字")}
          onChange={(event) => setDisplayName(event.target.value)}
          className="mt-1.5 min-h-10 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm placeholder:text-muted"
        />
        <p
          className="mt-3 text-sm font-medium [overflow-wrap:anywhere]"
          aria-live="polite"
        >
          <Trans>欢迎回来，{name}！</Trans>
        </p>
      </section>
      <div className="min-w-0 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <caption className="px-5 py-4 text-left text-base font-semibold sm:px-6 sm:pt-5">
            <Trans>订单记录示例</Trans> ·{" "}
            {t(orderCount, { count: orders.length })}
          </caption>
          <thead className="border-y border-line bg-paper text-muted">
            <tr>
              <th scope="col" className="py-2 pr-2 pl-5 font-medium sm:pl-6">
                <Trans>订单号</Trans>
              </th>
              <th scope="col" className="px-2 py-2 font-medium">
                <Trans>日期</Trans>
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                <Trans>金额</Trans>
              </th>
              <th scope="col" className="py-2 pr-5 pl-2 font-medium sm:pr-6">
                <Trans>状态</Trans>
              </th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="not-first:border-t border-line">
                <th scope="row" className="py-3 pr-2 pl-5 font-medium sm:pl-6">
                  {order.id}
                </th>
                <td className="px-2 py-3 text-muted">
                  <time dateTime={order.date}>
                    {dateFormat.format(new Date(order.date))}
                  </time>
                </td>
                <td className="px-2 py-3 text-right whitespace-nowrap tabular-nums">
                  {currencyFormat.format(order.total)}
                </td>
                <td className="py-3 pr-5 pl-2 sm:pr-6">
                  <span
                    data-shipped={order.shipped}
                    className="inline-block rounded-full bg-paper px-2 py-1 text-xs font-medium text-muted data-[shipped=true]:bg-emerald-50 data-[shipped=true]:text-emerald-800"
                  >
                    {t(order.status)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="rounded-xl border border-line bg-white px-5 py-4 text-sm sm:px-6 sm:py-5 md:col-span-2">
        <summary className="cursor-pointer font-medium">
          <Trans>怎样更新页面译文？</Trans>
        </summary>
        <p className="mt-2 leading-relaxed text-muted">
          <Trans>
            运行 {command} 同步词条，然后到 {catalog} 编辑并发布译文。
          </Trans>
        </p>
      </details>
    </div>
  );
}
