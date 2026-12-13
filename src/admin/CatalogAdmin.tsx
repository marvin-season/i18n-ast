"use client";

import { useState } from "react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";
import { messageId } from "@marvin-season/i18n-ast/core";
import type { CatalogView } from "@marvin-season/i18n-ast/admin";
import type { Message } from "@marvin-season/i18n-ast/catalog";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  History,
  Languages,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Upload,
} from "lucide-react";
import Link from "../navigation.ts";
import { defaults } from "../site-copy.ts";
import { headline, homeScope, introduction } from "./home-scope.ts";
import {
  field,
  iconButton,
  primaryButton,
  secondaryButton,
  statusLabel,
} from "./styles.ts";
import { useCatalog, type Filter } from "./useCatalog.tsx";

const emptyMessage: Message = {
  source: "",
  meaning: "",
  translations: {},
  references: [],
  archived: false,
};
const featured = new Map(
  [headline, introduction].map((source, index) => [messageId(source), index]),
);

export default function CatalogAdmin({
  initial,
  language,
  onPublication,
}: {
  initial: CatalogView;
  language: string;
  onPublication: () => void;
}) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const c = useCatalog(initial, language, onPublication, all ? "" : homeScope);
  const { locale, revision, loading, busy } = c;
  const label = c.label;
  const version = revision?.version ?? 0;
  const disabled = loading || busy;
  const rows = all
    ? c.pageRows
    : [...c.pageRows].sort(
        ([a], [b]) =>
          (featured.get(a) ?? featured.size) -
          (featured.get(b) ?? featured.size),
      );
  const total = new Intl.NumberFormat(
    initial.locales[language]?.formatLocale ?? language,
  ).format(c.total);

  return (
    <section
      id="catalog"
      aria-labelledby="catalog-title"
      className="scroll-mt-5 pb-12 sm:pb-16"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2
            id="catalog-title"
            className="text-2xl font-bold tracking-tight sm:text-3xl"
          >
            <Trans>翻译工作台</Trans>
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            <Trans>
              从首页标题开始，修改一条译文，发布后就能在对应语言的页面上看到它。
            </Trans>
          </p>
        </div>
        {locale && language !== locale && (
          <Link
            href={"/" + locale}
            className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
          >
            <Trans>查看 {label} 页面</Trans>
            <ArrowUpRight size={15} />
          </Link>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div className="flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-paper p-1">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={all === value}
                disabled={busy}
                className="min-h-8 rounded-md px-3 text-sm font-medium text-muted hover:text-accent aria-pressed:bg-white aria-pressed:text-accent aria-pressed:shadow-xs"
                onClick={() => {
                  if (all === value) return;
                  setAll(value);
                  c.setPage(1);
                }}
              >
                {value ? <Trans>全部词条</Trans> : <Trans>首页文案</Trans>}
              </button>
            ))}
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <button
              type="button"
              className={iconButton}
              disabled={busy}
              aria-label={t("刷新词库")}
              title={t("刷新词库")}
              onClick={() => void c.update()}
            >
              <RefreshCw size={16} />
            </button>
            <button
              type="button"
              className={secondaryButton}
              disabled={disabled || version < 2}
              aria-label={t("版本历史")}
              title={t("版本历史")}
              onClick={() => void c.showPreview(version - 1)}
            >
              <History size={16} />{" "}
              <span className="font-mono text-xs">v{version}</span>
            </button>
            <button
              type="button"
              className={primaryButton}
              disabled={disabled}
              onClick={() => void c.showPreview()}
            >
              <Upload size={16} />
              <Trans>发布词库</Trans>
              {c.count > 0 && " · " + c.count}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">
          <label className="flex min-w-0 items-center gap-2 text-sm font-medium text-muted">
            <Languages size={16} className="shrink-0" />
            <span className="sr-only">
              <Trans>目标语种</Trans>
            </span>
            <select
              className={field + " min-w-0 max-w-48"}
              disabled={busy || !locale}
              value={locale ?? ""}
              onChange={(event) => {
                c.setSelected(event.target.value);
                c.setPage(1);
              }}
            >
              {!locale && <option value="">{t("暂无目标语种")}</option>}
              {c.targets.map((code) => (
                <option key={code} value={code}>
                  {c.catalog.locales[code].label} · {code}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={iconButton}
            aria-label={t("新增语种")}
            title={t("新增语种")}
            disabled={disabled}
            onClick={() => c.setAddingLocale(true)}
          >
            <Plus size={16} />
          </button>
          {all && (
            <>
              <label className="relative min-w-28 flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute top-3 left-3 text-muted"
                />
                <span className="sr-only">
                  <Trans>搜索词条</Trans>
                </span>
                <input
                  className={field + " pl-9"}
                  type="search"
                  disabled={busy}
                  placeholder={t("搜索词条")}
                  value={c.query}
                  onChange={(event) => {
                    c.setQuery(event.target.value);
                    c.setPage(1);
                  }}
                />
              </label>
              <select
                className={field + " max-w-full sm:w-40"}
                aria-label={t("筛选")}
                value={c.filter}
                disabled={busy}
                onChange={(event) => {
                  c.setFilter(event.target.value as Filter);
                  c.setPage(1);
                }}
              >
                <option value="all">{t("全部词条")}</option>
                <option value="missing">{t("待翻译")}</option>
                <option value="translated">{t("已填写")}</option>
                <option value="pending">{t("待发布")}</option>
                <option value="archived">{t("已归档")}</option>
              </select>
              <button
                type="button"
                className={secondaryButton + " ml-auto"}
                disabled={disabled || !locale}
                onClick={() => c.edit({ message: emptyMessage })}
              >
                <Plus size={16} /> <Trans>新增词条</Trans>
              </button>
            </>
          )}
        </div>

        {c.dialogs}
        <div
          className="max-h-[24rem] min-h-36 overflow-auto"
          aria-busy={loading}
        >
          <table
            id="catalog-table"
            aria-label={t("词条列表")}
            className="w-full table-fixed text-left text-sm"
          >
            <thead className="sticky top-0 z-10 bg-paper text-xs text-muted">
              <tr>
                <th
                  scope="col"
                  className="w-[39%] px-4 py-2.5 font-medium sm:px-5"
                >
                  <Trans>原文</Trans>
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  <Trans>译文</Trans>
                </th>
                <th
                  scope="col"
                  className="hidden w-32 px-3 py-2.5 font-medium sm:table-cell"
                >
                  <Trans>状态</Trans>
                </th>
                <th scope="col" className="w-14 sm:w-24">
                  <span className="sr-only">
                    <Trans>编辑词条</Trans>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading || !rows.length ? (
                <tr>
                  <td colSpan={4} className="px-4 py-9 text-center text-muted">
                    {loading ? (
                      <Trans>正在加载词库…</Trans>
                    ) : c.hasFilters && all ? (
                      <button
                        type="button"
                        className="text-accent hover:underline"
                        onClick={() => {
                          c.setQuery("");
                          c.setFilter("all");
                          c.setPage(1);
                        }}
                      >
                        <Trans>没有匹配的词条，清除筛选</Trans>
                      </button>
                    ) : (
                      <Trans>暂无词条</Trans>
                    )}
                  </td>
                </tr>
              ) : (
                rows.map(([id, message]) => {
                  const draft = message.translations[locale];
                  const published = revision?.translations[locale]?.[id];
                  const fallback = defaults[locale]?.[id];
                  const state = message.archived
                    ? "archived"
                    : draft !== published
                      ? "pending"
                      : published
                        ? "published"
                        : "missing";
                  const status = {
                    archived: t("已归档"),
                    pending: t("待发布"),
                    published: t("已发布"),
                    missing: fallback ? t("内置译文") : t("待翻译"),
                  }[state];

                  return (
                    <tr key={id} className="hover:bg-paper/70">
                      <td className="px-4 py-3 align-top sm:px-5">
                        <div lang="zh" className="font-medium text-ink">
                          {message.source}
                        </div>
                        {message.meaning && (
                          <div lang="zh" className="mt-1 text-xs text-muted">
                            {message.meaning}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <div lang={locale} className="text-ink">
                          {draft || fallback || "—"}
                        </div>
                        <span className="mt-1 block text-xs text-muted sm:hidden">
                          {status}
                        </span>
                      </td>
                      <td className="hidden px-3 py-3 align-top sm:table-cell">
                        <span className={statusLabel} data-status={state}>
                          {status}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-right align-top sm:px-5">
                        <button
                          type="button"
                          className="inline-grid size-9 place-items-center rounded-md text-accent enabled:hover:bg-accent-soft"
                          disabled={disabled || !locale}
                          title={t("编辑词条")}
                          aria-label={t("编辑词条") + " · " + message.source}
                          onClick={() => c.edit({ id, message })}
                        >
                          <Pencil size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs text-muted sm:px-5">
          <span aria-live="polite">
            <Trans>共 {total} 条词条</Trans>
          </span>
          {all && c.pageCount > 1 && (
            <nav
              aria-label={t("词条分页")}
              className="flex items-center gap-2 font-mono"
            >
              <button
                type="button"
                className={iconButton + " size-8"}
                aria-label={t("上一页")}
                title={t("上一页")}
                disabled={disabled || c.currentPage === 1}
                onClick={() => c.setPage(c.currentPage - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              {c.currentPage} / {c.pageCount}
              <button
                type="button"
                className={iconButton + " size-8"}
                aria-label={t("下一页")}
                title={t("下一页")}
                disabled={disabled || c.currentPage >= c.pageCount}
                onClick={() => c.setPage(c.currentPage + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
