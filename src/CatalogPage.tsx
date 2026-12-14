"use client";

import { ChevronDown, Globe } from "lucide-react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";
import type { CatalogView } from "@marvin-season/i18n-ast/admin";
import Link, { pageHref } from "./navigation.ts";
import CatalogAdmin from "./admin/CatalogAdmin.tsx";
import { AdminText } from "./admin/text.ts";
import type { DemoProps } from "./app/DemoPage.tsx";

const cls = String.raw;
const wrap = cls`mx-auto flex min-h-16 max-w-[1184px] flex-wrap items-center justify-between gap-4 px-5 py-2 sm:px-8`;

export default function CatalogPage({
  initial,
  localeOptions,
}: DemoProps & { initial: CatalogView }) {
  const { language, t } = useTranslation();
  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="border-b border-line bg-paper">
        <div className={wrap}>
          <Link
            href={"/" + language}
            className="inline-flex min-h-10 items-center text-sm font-medium hover:text-accent"
          >
            <Trans>返回首页</Trans>
          </Link>
          <label className="relative flex items-center">
            <Globe
              size={16}
              className="pointer-events-none absolute left-2.5 text-muted"
            />
            <select
              aria-label={t("语言")}
              value={language}
              className="h-9 max-w-36 cursor-pointer appearance-none rounded-lg border border-line bg-white pr-8 pl-8.5 text-sm"
              onChange={(event) => {
                const url = new URL(window.location.href);
                window.location.assign(
                  pageHref("/" + event.target.value + "/admin", url),
                );
              }}
            >
              {Object.keys(localeOptions).map((code) => (
                <option value={code} key={code}>
                  {localeOptions[code].label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-2.5"
            />
          </label>
        </div>
      </header>
      <AdminText.Provider value={t}>
        <CatalogAdmin initial={initial} />
      </AdminText.Provider>
    </div>
  );
}
