"use client";

import Link from "next/link";

import { useState } from "react";
import { Trans, transValue, useTranslation } from "@/i18n";

const sampleOrders = [
  { id: "A-1042", date: "2026-01-12", total: 1280.5, shipped: true },
  { id: "A-1043", date: "2026-01-15", total: 89, shipped: false },
];

export default function App({ revision }: { revision: number }) {
  const { t, language, changeLanguage } = useTranslation();
  const [count, setCount] = useState(0);
  const name = t(`张三`);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5 sm:pb-6">
        <div>
          <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
            {t("国际化演示")}
          </h1>
          <p className="mt-1 text-xs text-muted tabular-nums sm:text-sm">
            {t("词库版本 v{{version}}", { version: revision })}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm w-full justify-between sm:w-auto">
          <select
            aria-label={t("语言")}
            value={language}
            onChange={(event) => void changeLanguage(event.target.value)}
            className="rounded-lg border border-line bg-white px-3 py-2 min-h-10 font-medium"
          >
            <option value="zh">简体中文</option>
            <option value="en">English</option>
          </select>
          <Link
            href="/admin"
            className="font-medium text-accent inline-flex min-h-10 items-center justify-center rounded-lg px-3 hover:bg-accent-soft"
          >
            {t("词库管理")}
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
            {transValue(
              "name",
              <span className="bg-linear-to-r from-blue-700 to-violet-700 bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">
                {name}
              </span>,
            )}
          </Trans>
        </h2>
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <p
            className="text-sm text-muted w-full tabular-nums pb-1"
            aria-live="polite"
          >
            <Trans>
              当前数字：
              {transValue(
                "count",
                <strong className="text-base font-semibold text-accent">
                  {count}
                </strong>,
              )}
            </Trans>
          </p>
          <button
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm hover:bg-paper flex-1 min-h-10 font-medium"
            onClick={() => setCount(count - 1)}
          >
            {t("减少")}
          </button>
          <button
            className="rounded-lg bg-accent px-3 py-2 text-sm text-white hover:bg-accent-hover flex-1 min-h-10 font-medium"
            onClick={() => setCount(count + 1)}
          >
            {t("增加")}
          </button>
        </div>
      </section>
      <section className="mt-4 grid overflow-hidden rounded-xl border border-line bg-white text-sm sm:grid-cols-2">
        <div className="min-w-0 px-5 py-4 sm:px-6 sm:py-5">
          <p className="text-muted">{t("导航菜单")}</p>
          <p className="mt-1 font-medium text-base [overflow-wrap:anywhere]">
            {t("订单", { meaning: "导航菜单" })}
          </p>
        </div>
        <div className="min-w-0 border-t border-line px-5 py-4 sm:border-t-0 sm:border-l sm:px-6 sm:py-5">
          <p className="text-muted">{t("商品列表")}</p>
          <p className="mt-1 font-medium text-base [overflow-wrap:anywhere]">
            {t("订单", { meaning: "商品列表" })}
          </p>
        </div>
      </section>
      <DemoExamples />
    </main>
  );
}

function DemoExamples() {
  const { t, language } = useTranslation();
  const [displayName, setDisplayName] = useState("");
  const name = displayName.trim() || t("访客");
  const locale = language === "en" ? "en-US" : "zh-CN";
  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const currencyFormat = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "CNY",
  });

  return (
    <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className="min-w-0 rounded-xl border border-line bg-white px-5 py-4 sm:px-6 sm:py-5">
        <h2 className="text-base font-semibold">{t("称呼预览")}</h2>
        <label
          htmlFor="demo-display-name"
          className="mt-3 block text-sm text-muted"
        >
          {t("显示名称")}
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
            {t("订单记录示例")}
          </caption>
          <thead className="border-y border-line bg-paper text-muted">
            <tr>
              <th scope="col" className="py-2 pr-2 pl-5 font-medium sm:pl-6">
                {t("订单号")}
              </th>
              <th scope="col" className="px-2 py-2 font-medium">
                {t("日期")}
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                {t("金额")}
              </th>
              <th scope="col" className="py-2 pr-5 pl-2 font-medium sm:pr-6">
                {t("状态")}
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
                    {shipped ? t("已发货") : t("待发货")}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="rounded-xl border border-line bg-white px-5 py-4 text-sm sm:px-6 sm:py-5 md:col-span-2">
        <summary className="cursor-pointer font-medium">
          {t("怎样更新页面译文？")}
        </summary>
        <p className="mt-2 leading-relaxed text-muted">
          <Trans>
            运行{" "}
            {transValue(
              "command",
              <code className="rounded bg-paper px-1.5 py-0.5 text-ink">
                pnpm i18n:sync
              </code>,
            )}{" "}
            同步词条，然后到{" "}
            {transValue(
              "catalog",
              <Link
                href="/admin"
                className="text-accent underline underline-offset-2"
              >
                {t("词库管理")}
              </Link>,
            )}{" "}
            编辑并发布译文。
          </Trans>
        </p>
      </details>
      <p>{t("怎样更新页面译文？")}</p>
    </div>
  );
}
