"use client";

import Link from "next/link";

import { useState } from "react";
import { useTranslation } from "@/i18n";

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
          {t("你好，{{name}}", { name })}
        </h2>
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <p
            className="text-sm text-muted w-full tabular-nums pb-1"
            aria-live="polite"
          >
            {t("当前数字：{{count}}", { count })}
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
    </main>
  );
}
