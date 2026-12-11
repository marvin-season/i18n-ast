"use client";

import Link from "next/link";

import { useState } from "react";
import { useTranslation } from "@/i18n";

export default function App({ revision }: { revision: number }) {
  const { t, language, changeLanguage } = useTranslation();
  const [count, setCount] = useState(0);
  const name = t(`张三`);

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-14">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-xl font-semibold">{t("国际化演示")}</h1>
          <p className="mt-1 text-sm text-muted">
            {t("词库版本 v{{version}}", { version: revision })}
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm w-full justify-between sm:w-auto">
          <select
            aria-label={t("语言")}
            value={language}
            onChange={(event) => void changeLanguage(event.target.value)}
            className="rounded-md border border-line bg-white px-3 py-2"
          >
            <option value="zh">简体中文</option>
            <option value="en">English</option>
          </select>
          <Link
            href="/admin"
            className="font-medium text-accent underline-offset-4 hover:underline inline-flex min-h-10 items-center"
          >
            {t("词库管理")}
          </Link>
        </div>
      </header>
      <section className="py-8 sm:py-12">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("你好，{{name}}", { name })}
        </h2>
        <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
          <p
            className="mr-2 text-sm text-muted w-full sm:w-auto tabular-nums"
            aria-live="polite"
          >
            {t("当前数字：{{count}}", { count })}
          </p>
          <button
            className="rounded-md border border-line bg-white px-3 py-2 text-sm hover:bg-paper flex-1 sm:flex-none"
            onClick={() => setCount(count - 1)}
          >
            {t("减少")}
          </button>
          <button
            className="rounded-md bg-accent px-3 py-2 text-sm text-white hover:bg-accent-hover flex-1 sm:flex-none"
            onClick={() => setCount(count + 1)}
          >
            {t("增加")}
          </button>
        </div>
      </section>
      <section className="grid gap-4 border-t border-line py-6 text-sm sm:grid-cols-2">
        <div>
          <p className="text-muted">{t("导航菜单")}</p>
          <p className="mt-1 font-medium">
            {t("订单", { meaning: "导航菜单" })}
          </p>
        </div>
        <div>
          <p className="text-muted">{t("商品列表")}</p>
          <p className="mt-1 font-medium">
            {t("订单", { meaning: "商品列表" })}
          </p>
        </div>
      </section>
    </main>
  );
}
