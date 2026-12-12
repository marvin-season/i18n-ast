"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, ShoppingCart, CalendarClock } from "lucide-react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";
import {
  localeCookieAttributes,
  localeCookieName,
} from "./i18n/locale-preference.ts";
import type { DemoProps } from "./app/DemoPage.tsx";

const cls = String.raw;
const linkCls = cls`inline-flex min-h-10 items-center gap-2 border-b-2 border-transparent px-1 text-sm font-medium text-muted hover:text-accent aria-[current=page]:border-accent aria-[current=page]:text-accent`;

export default function DemoHeader({
  revision: version,
  localeOptions,
}: DemoProps) {
  const { language, changeLanguage } = useTranslation();
  const path = usePathname();
  const home = path === "/" || path === "/en";
  useEffect(() => {
    document.documentElement.lang = language;
    document.cookie = `${localeCookieName}=${language}; ${localeCookieAttributes}`;
  }, [language]);
  return (
    <>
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
            onChange={(event) => {
              const locale = event.target.value;
              if (home && (locale === "en" || path === "/en")) {
                document.cookie = `${localeCookieName}=${locale}; ${localeCookieAttributes}`;
                window.location.assign(locale === "en" ? "/en" : "/");
              } else void changeLanguage(locale);
            }}
            className="rounded-lg border border-line bg-white px-3 py-2 min-h-10 font-medium max-w-[45vw]"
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

      <nav className="flex flex-wrap gap-x-5 border-b border-line pt-2">
        <Link
          className={linkCls}
          href={language === "en" ? "/en" : "/"}
          aria-current={home ? "page" : undefined}
        >
          <House size={16} />
          <Trans>首页</Trans>
        </Link>
        <Link
          className={linkCls}
          href="/examples/cart"
          aria-current={path === "/examples/cart" ? "page" : undefined}
        >
          <ShoppingCart size={16} />
          <Trans>购物车</Trans>
        </Link>
        <Link
          className={linkCls}
          href="/examples/meeting"
          aria-current={path === "/examples/meeting" ? "page" : undefined}
        >
          <CalendarClock size={16} />
          <Trans>会议时间</Trans>
        </Link>
        {home && localeOptions.en && (
          <a
            className={linkCls + " ml-auto"}
            href={path === "/en" ? "/" : "/en"}
            hrefLang={path === "/en" ? "zh" : "en"}
            onClick={() => {
              document.cookie = `${localeCookieName}=${path === "/en" ? "zh" : "en"}; ${localeCookieAttributes}`;
            }}
          >
            {localeOptions[path === "/en" ? "zh" : "en"].label}
          </a>
        )}
      </nav>
    </>
  );
}
