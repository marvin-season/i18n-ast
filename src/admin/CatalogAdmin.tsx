"use client";
import { useEffect, useState } from "react";
import { msg } from "@marvin-season/i18n-ast";
import { messageId } from "@marvin-season/i18n-ast/core";
import {
  History,
  RefreshCw,
  Plus,
  Search,
  Upload,
  Languages,
  Pencil,
  LoaderCircle,
} from "lucide-react";
import { useRouter } from "../navigation.ts";
import { defaults } from "../site-copy.ts";
import type { DemoProps } from "../app/DemoPage.tsx";
import { useAdminText } from "./text.ts";
import { useCatalog, type Filter } from "./useCatalog.tsx";
import type { Message } from "@marvin-season/i18n-ast/catalog";
import type { CatalogView } from "@marvin-season/i18n-ast/admin";
import {
  field,
  iconButton,
  primaryButton,
  secondaryButton,
  statusLabel,
} from "./styles.ts";

const emptyMessage: Message = {
  source: "",
  meaning: "",
  translations: {},
  references: [],
  archived: false,
};
const pageSizes = [10, 20, 50];

type Home = DemoProps & {
  language: string;
  all: boolean;
  setAll: (value: boolean) => void;
  editing: string;
  clear: () => void;
};

function Refresh() {
  const router = useRouter();
  useEffect(() => {
    router.refresh();
  }, [router]);
  return null;
}

export default function CatalogAdmin({
  initial,
  home,
}: {
  initial: CatalogView;
  home?: Home;
}) {
  const t = useAdminText();
  const [refresh, setRefresh] = useState(0);
  const [target, setTarget] = useState("");
  const scoped = home && !home.all;
  const c = useCatalog(
    initial,
    target || home?.language,
    home
      ? (next) => {
          if (home.onPublication) home.onPublication();
          else setRefresh(next.editVersion);
        }
      : undefined,
    scoped ? "src/App.tsx" : "",
  );
  const {
    busy,
    loading,
    locale,
    revision,
    pageRows,
    currentPage,
    pageCount,
    total,
    tableRef,
    label,
    dialogs,
    editor,
    edit,
    goToPage,
    pageSize,
    setPageSize,
    setPage,
    hasFilters,
    setQuery,
    setFilter,
    startIndex,
    endIndex,
  } = c;
  const version = revision?.version ?? home?.revision ?? 0;
  const disabled = busy || loading;
  useEffect(() => {
    if (!home && location.pathname === "/admin")
      location.replace("/zh#catalog");
  }, [home]);
  useEffect(() => {
    if (!home?.editing || disabled) return;
    const id = messageId(home.editing);
    const message = c.catalog.messages[id];
    const frame = requestAnimationFrame(() => {
      home.clear();
      if (message && locale) edit({ id, message });
      else document.getElementById("catalog")?.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, [home, disabled, c.catalog, locale, edit]);
  const Container = home ? "section" : "main";
  return (
    <Container
      id="catalog"
      className="mx-auto max-w-[1184px] scroll-mt-2 px-5 py-9 text-sm sm:px-8 lg:py-12"
    >
      {refresh > 0 && <Refresh key={refresh} />}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-semibold">{t(msg("词库管理"))}</h2>
          <span className="font-mono text-sm text-muted">v{version}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className={iconButton}
            disabled={busy}
            title={t(msg("刷新词库"))}
            onClick={() => void c.update()}
          >
            <RefreshCw size={16} />
          </button>
          <button
            className={iconButton}
            disabled={disabled || version < 2}
            title={t(msg("版本历史"))}
            onClick={() => void c.showPreview(version - 1)}
          >
            <History size={16} />
          </button>
          <button
            className={secondaryButton}
            disabled={disabled || !locale}
            onClick={() => c.edit({ message: emptyMessage })}
          >
            <Plus size={16} />
            {t(msg("新增词条"))}
          </button>
          <button
            className={primaryButton}
            disabled={disabled}
            onClick={() => void c.showPreview()}
          >
            <Upload size={16} />
            {t(msg("发布词库"))}
            {c.count > 0 && " · " + c.count}
          </button>
        </div>
      </header>
      {dialogs}
      <div className="flex flex-wrap items-center gap-2 py-5">
        {home && (
          <div className="mr-auto inline-flex rounded-lg bg-paper p-1">
            {[false, true].map((all) => (
              <button
                key={String(all)}
                disabled={busy}
                aria-pressed={home.all === all}
                onClick={() => home.setAll(all)}
                className="flex min-h-9 items-center gap-2 rounded-md px-3 text-muted hover:text-ink aria-pressed:bg-white aria-pressed:font-medium aria-pressed:text-accent aria-pressed:shadow-sm"
              >
                {all ? t(msg("全部词条")) : t(msg("首页文案"))}
              </button>
            ))}
          </div>
        )}
        {!scoped && (
          <>
            <label className="relative min-w-40 flex-1">
              <Search size={16} className="absolute top-3 left-3 text-muted" />
              <input
                type="search"
                disabled={busy}
                className={field + " pl-9"}
                aria-label={t(msg("搜索词条"))}
                placeholder={t(msg("搜索词条"))}
                value={c.query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label>
              <select
                className={field}
                disabled={busy}
                aria-label={t(msg("筛选"))}
                value={c.filter}
                onChange={(e) => {
                  setFilter(e.target.value as Filter);
                  setPage(1);
                }}
              >
                <option value="all">{t(msg("全部词条"))}</option>
                <option value="missing">{t(msg("待翻译"))}</option>
                <option value="translated">{t(msg("已填写"))}</option>
                <option value="pending">{t(msg("待发布"))}</option>
                <option value="archived">{t(msg("已归档"))}</option>
              </select>
            </label>
          </>
        )}
        <div className="flex min-w-0 items-center gap-2">
          <Languages size={18} className="shrink-0 text-muted" />
          <select
            aria-label={t(msg("目标语种"))}
            className={field + " min-w-0 max-w-44"}
            disabled={busy || !locale}
            value={locale ?? ""}
            onChange={(e) => {
              if (home) setTarget(e.target.value);
              else c.setSelected(e.target.value);
              setPage(1);
            }}
          >
            {!locale && <option value="">{t(msg("暂无目标语种"))}</option>}
            {c.targets.map((code) => (
              <option key={code} value={code}>
                {c.catalog.locales[code].label}
              </option>
            ))}
          </select>
          <button
            className={iconButton}
            disabled={disabled}
            title={t(msg("新增语种"))}
            onClick={() => {
              c.setError("");
              c.setNotice("");
              c.setAddingLocale(true);
            }}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <div className="rounded-lg border border-line">
        <table
          ref={tableRef}
          id="catalog-table"
          tabIndex={-1}
          aria-busy={loading}
          className="w-full table-fixed border-collapse text-left text-sm max-sm:block scroll-mt-4"
          role="table"
          aria-label={t(msg("词条列表"))}
        >
          <thead
            className="border-b border-line bg-paper text-muted max-sm:sr-only sm:sticky sm:top-0 sm:z-20"
            role="rowgroup"
          >
            <tr role="row">
              <th
                className="w-[38%] px-4 py-3 font-medium"
                scope="col"
                role="columnheader"
              >
                {t(msg("原文 · 简体中文"))}
              </th>
              <th
                className="px-4 py-3 font-medium"
                scope="col"
                role="columnheader"
              >
                {label} {t(msg("译文"))}
              </th>
              <th
                className="w-28 px-4 py-3 font-medium"
                scope="col"
                role="columnheader"
              >
                {t(msg("状态"))}
              </th>
              <th
                className="w-20 px-4 py-3 text-right font-medium"
                scope="col"
                role="columnheader"
              >
                {t(msg("操作"))}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line max-sm:block" role="rowgroup">
            {loading ? (
              <tr className="max-sm:block">
                <td colSpan={4} className="py-10 max-sm:block">
                  <LoaderCircle className="mx-auto text-accent motion-safe:animate-spin" />
                </td>
              </tr>
            ) : (
              pageRows.map(([id, message]) => {
                const draft = message.translations[locale];
                const published = revision?.translations[locale]?.[id];
                const fallback = defaults[locale]?.[id];
                const status = message.archived
                  ? { state: "archived", text: t(msg("已归档")) }
                  : draft !== published
                    ? { state: "pending", text: t(msg("待发布")) }
                    : published
                      ? { state: "published", text: t(msg("已发布")) }
                      : fallback
                        ? { state: "default", text: t(msg("内置译文")) }
                        : { state: "missing", text: t(msg("待翻译")) };
                return (
                  <tr
                    key={id}
                    data-editing={editor?.id === id}
                    className="max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-y-2 max-sm:px-4 max-sm:py-3 max-sm:first:rounded-t-xl data-[editing=true]:bg-accent-soft data-[editing=false]:hover:bg-paper/60"
                    role="row"
                  >
                    <td
                      className="px-4 py-3 align-top break-words whitespace-pre-wrap max-sm:col-span-2 max-sm:min-w-0 max-sm:p-0"
                      role="cell"
                    >
                      <div lang="zh" className="font-medium leading-6">
                        {message.source}
                      </div>
                      {message.meaning && (
                        <div className="mt-0.5 text-xs text-muted leading-5">
                          {message.meaning}
                        </div>
                      )}
                    </td>
                    <td
                      className="px-4 py-3 align-top break-words whitespace-pre-wrap max-sm:col-span-2 max-sm:min-w-0 max-sm:p-0 leading-6"
                      role="cell"
                    >
                      <span
                        className="mb-0.5 block text-xs text-muted sm:hidden"
                        aria-hidden="true"
                      >
                        {label} {t(msg("译文"))}
                      </span>
                      <span lang={locale}>{draft || fallback || "—"}</span>
                    </td>
                    <td
                      className="px-4 py-3 align-top whitespace-nowrap text-muted max-sm:self-center max-sm:p-0 sm:max-lg:px-2"
                      role="cell"
                    >
                      <span className={statusLabel} data-status={status.state}>
                        {status.text}
                      </span>
                      {message.references.length > 0 && (
                        <div className="mt-1 text-xs">
                          {message.references.length} {t(msg("处引用"))}
                        </div>
                      )}
                    </td>
                    <td
                      className="px-4 py-3 text-right align-top max-sm:p-0"
                      role="cell"
                    >
                      <button
                        type="button"
                        className="font-medium text-accent rounded-md px-2 py-1 hover:bg-accent-soft max-sm:min-h-9 max-sm:px-3 inline-grid place-items-center size-10"
                        aria-label={t(msg("编辑")) + " · " + message.source}
                        title={t(msg("编辑词条"))}
                        disabled={loading || busy || !locale || c.addingLocale}
                        onClick={() => edit({ id, message })}
                      >
                        <Pencil size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
            {!loading && !total && (
              <tr className="max-sm:block" role="row">
                <td
                  colSpan={4}
                  className="px-4 py-12 text-center text-muted max-sm:block"
                  role="cell"
                >
                  {!scoped && hasFilters
                    ? t(msg("没有符合筛选条件的词条。"))
                    : t(msg("暂无词条"))}
                  {!scoped && hasFilters && (
                    <button
                      type="button"
                      className="mx-auto mt-3 block min-h-9 rounded-md px-3 font-medium text-accent hover:bg-accent-soft"
                      onClick={() => {
                        setQuery("");
                        setFilter("all");
                        setPage(1);
                      }}
                    >
                      {t(msg("清除筛选"))}
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {!scoped && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
            <p className="text-muted tabular-nums" aria-live="polite">
              {home ? (
                <>
                  {total ? startIndex + 1 : 0}–{endIndex} / {total} ·{" "}
                  {t(msg("已填写"))} {c.filled}/
                  {c.paging?.active ?? c.active.length}
                </>
              ) : total ? (
                `第 ${startIndex + 1}–${endIndex} 条，共 ${total} 条`
              ) : (
                "共 0 条"
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={t(msg("每页条数"))}
                className="min-h-10 rounded-lg border border-line px-2"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              {pageCount > 1 && (
                <>
                  <button
                    className={secondaryButton}
                    aria-controls="catalog-table"
                    disabled={disabled || currentPage === 1}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    {t(msg("上一页"))}
                  </button>
                  <span>
                    {currentPage} / {pageCount}
                  </span>
                  <button
                    className={secondaryButton}
                    aria-controls="catalog-table"
                    disabled={disabled || currentPage === pageCount}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    {t(msg("下一页"))}
                  </button>
                </>
              )}
            </div>
          </footer>
        )}
      </div>
    </Container>
  );
}
