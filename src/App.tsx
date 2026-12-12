"use client";

import Link from "next/link";

import { useState } from "react";
import { Trans, useTranslation } from "@/i18n";
import type { LocaleOptions } from "@/i18n/config.ts";

const sampleOrders = [
  { id: "A-1042", date: "2026-01-12", total: 1280.5, shipped: true },
  { id: "A-1043", date: "2026-01-15", total: 89, shipped: false },
];

export default function App({
  revision: version,
  localeOptions,
}: {
  revision: number;
  localeOptions: LocaleOptions;
}) {
  const { language, changeLanguage } = useTranslation();
  const [count, setCount] = useState(0);
  const name = <Trans>张三</Trans>;

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5 sm:pb-6">
        <div>
          <h3 className="font-semibold tracking-tight">
            <Trans>国际化演示</Trans>
          </h3>
          <p className="mt-1 text-xs text-muted tabular-nums sm:text-sm">
            <Trans>词库版本 v{version}</Trans>
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm w-full justify-between sm:w-auto">
          <span id="demo-language-label" className="sr-only">
            <Trans>语言</Trans>
          </span>
          <select
            aria-labelledby="demo-language-label"
            value={language}
            onChange={(event) => void changeLanguage(event.target.value)}
            className="rounded-lg border border-line bg-white px-3 py-2 min-h-10 font-medium"
          >
            {Object.keys(localeOptions).map((locale) => (
              <option key={locale} value={locale}>
                {localeOptions[locale].label}
              </option>
            ))}
          </select>
          <Link
            href="/admin"
            className="font-medium text-accent inline-flex min-h-10 items-center justify-center rounded-lg px-3 hover:bg-accent-soft"
          >
            <Trans>词库管理</Trans>
            <span className="ml-2 text-base leading-none" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </header>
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
            <Trans meaning="导航菜单">订单</Trans>
          </p>
        </div>
        <div className="min-w-0 border-t border-line px-5 py-4 sm:border-t-0 sm:border-l sm:px-6 sm:py-5">
          <p className="text-muted">
            <Trans>商品列表</Trans>
          </p>
          <p className="mt-1 font-medium text-base [overflow-wrap:anywhere]">
            <Trans meaning="商品列表">订单</Trans>
          </p>
        </div>
      </section>
      <DemoExamples locale={localeOptions[language].formatLocale} />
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
    <Link href="/admin" className="text-accent underline underline-offset-2">
      <Trans>词库管理</Trans>
    </Link>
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
            <Trans>订单记录示例</Trans>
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
            {sampleOrders.map(({ id, date, total, shipped }) => (
              <tr key={id} className="not-first:border-t border-line">
                <th scope="row" className="py-3 pr-2 pl-5 font-medium sm:pl-6">
                  {id}
                </th>
                <td className="px-2 py-3 text-muted">
                  <time dateTime={date}>
                    {dateFormat.format(new Date(date))}
                  </time>
                </td>
                <td className="px-2 py-3 text-right whitespace-nowrap tabular-nums">
                  {currencyFormat.format(total)}
                </td>
                <td className="py-3 pr-5 pl-2 sm:pr-6">
                  <span
                    data-shipped={shipped}
                    className="inline-block rounded-full bg-paper px-2 py-1 text-xs font-medium text-muted data-[shipped=true]:bg-emerald-50 data-[shipped=true]:text-emerald-800"
                  >
                    {shipped ? <Trans>已发货</Trans> : <Trans>待发货</Trans>}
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
