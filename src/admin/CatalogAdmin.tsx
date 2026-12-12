"use client";

import { defaultLocale } from "../i18n/config.ts";
import LocaleForm from "./LocaleForm.tsx";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Message } from "../i18n/catalog.ts";
import type { CatalogAction, CatalogView } from "../i18n/catalog-view.ts";
import MessageEditor, { type EditorSelection } from "./MessageEditor.tsx";
import {
  field,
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
type Filter = "all" | "missing" | "translated" | "archived";
const pageSizes = [10, 20, 50];

function translationStatus(
  message: Message,
  locale: string,
  published: string | undefined,
) {
  if (message.archived) return { state: "archived", text: "已归档" };
  if (
    message.translations[locale] &&
    message.translations[locale] === published
  )
    return { state: "published", text: "已发布" };
  if (message.translations[locale] || published)
    return { state: "pending", text: "待发布" };
  return { state: "missing", text: "待翻译" };
}

export default function CatalogAdmin({ initial }: { initial: CatalogView }) {
  const [catalog, setCatalog] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editor, setEditor] = useState<EditorSelection>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const tableRef = useRef<HTMLTableElement>(null);

  const [addingLocale, setAddingLocale] = useState(false);
  const [selected, setSelected] = useState("");
  const targets = Object.keys(catalog.locales).filter(
    (code) => code !== defaultLocale,
  );
  const locale = targets.includes(selected) ? selected : targets[0];
  const label = catalog.locales[locale]?.label;
  const messages = Object.entries(catalog.messages);
  const revision = catalog.revision;
  const needle = query.trim().toLowerCase();
  const hasFilters = Boolean(needle) || filter !== "all";
  const rows = messages.filter(([, message]) => {
    if (filter === "archived" ? !message.archived : message.archived)
      return false;
    if (filter === "missing" && message.translations[locale]) return false;
    if (filter === "translated" && !message.translations[locale]) return false;
    return [
      message.source,
      message.translations[locale] ?? "",
      message.meaning,
      ...message.references.map(({ file }) => file),
    ].some((value) => value.toLowerCase().includes(needle));
  });
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, rows.length);
  const pageRows = rows.slice(startIndex, endIndex);

  if (page !== currentPage) setPage(currentPage);

  function goToPage(nextPage: number) {
    setPage(nextPage);
    tableRef.current?.focus({ preventScroll: true });
    tableRef.current?.scrollIntoView({ block: "start" });
  }

  async function update(command?: CatalogAction, title = "已刷新词库") {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const response = await fetch(
        "/api/catalog",
        command
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                editVersion: catalog.editVersion,
                command,
              }),
            }
          : { cache: "no-store" },
      );
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        throw new Error(failure?.error ?? "词库请求失败，请重试。");
      }
      const next: CatalogView = await response.json();
      setCatalog(next);
      if (command?.action === "addLocale") {
        setSelected(Intl.getCanonicalLocales(command.draft.code)[0]);
        setAddingLocale(false);
        setQuery("");
        setFilter("all");
        setPage(1);
      }
      if (command?.action !== "publish") setEditor(undefined);
      setNotice(
        command?.action === "publish"
          ? next.revision?.version !== revision?.version
            ? "已发布 v" + next.revision?.version
            : "当前词库没有待发布的变更。"
          : title,
      );
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(false);
    }
  }

  function edit(selection: EditorSelection) {
    setError("");
    setEditor(selection);
    requestAnimationFrame(() =>
      document.getElementById("editor-title")?.focus(),
    );
  }

  return (
    <main lang="zh" className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5 sm:pb-6">
        <div>
          <Link
            href="/"
            className="text-sm font-medium text-accent underline-offset-4 hover:underline inline-flex items-center gap-1.5"
          >
            <span aria-hidden="true">←</span>
            返回演示
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              词库管理
            </h1>
            <p className="text-sm text-muted tabular-nums rounded-full border border-line bg-white px-2.5 py-1">
              已发布 v{revision?.version ?? 0}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>button]:flex-1">
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={() => void update()}
          >
            刷新词库
          </button>
          <button
            type="button"
            className={secondaryButton}
            disabled={busy || Boolean(editor) || addingLocale}
            onClick={() => {
              setAddingLocale(true);
              setError("");
              setNotice("");
            }}
          >
            新增语种
          </button>
          <button
            type="button"
            className={primaryButton}
            disabled={busy || Boolean(editor)}
            onClick={() => void update({ action: "publish" })}
          >
            发布词库
          </button>
        </div>
      </header>

      {addingLocale && (
        <LocaleForm
          busy={busy}
          onClose={() => {
            setAddingLocale(false);
            setError("");
          }}
          onSave={(draft) =>
            void update(
              { action: "addLocale", draft },
              "已新增语种 · " + draft.label,
            )
          }
        />
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm text-accent">
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm break-words text-red-800"
        >
          {error}
        </p>
      )}

      <section
        aria-label="词条筛选"
        className="flex flex-wrap items-center gap-2 py-2 sm:gap-3 sticky top-0 z-30 bg-paper sm:h-20 sm:flex-nowrap sm:py-0"
      >
        <select
          aria-label="目标语种"
          className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm min-w-0 max-sm:flex-1 min-h-10"
          disabled={busy || Boolean(editor) || !locale}
          value={locale ?? ""}
          onChange={(event) => {
            setSelected(event.target.value);
            setPage(1);
          }}
        >
          {!locale && <option value="">暂无目标语种</option>}
          {targets.map((code) => (
            <option key={code} value={code}>
              {catalog.locales[code].label}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label="搜索原文、译文、语义或文件"
          placeholder="搜索文案、语义或路径"
          className={field + " min-w-0 sm:max-w-md flex-1 max-sm:flex-none"}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="翻译状态"
          className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm min-w-0 max-sm:flex-1 min-h-10"
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value as Filter);
            setPage(1);
          }}
        >
          <option value="all">全部活跃词条</option>
          <option value="missing">待翻译</option>
          <option value="translated">已填写</option>
          <option value="archived">已归档</option>
        </select>
        <button
          type="button"
          className={secondaryButton + " sm:ml-auto"}
          disabled={busy || !locale || addingLocale}
          onClick={() => edit({ message: emptyMessage })}
        >
          新增词条
        </button>
      </section>
      <div
        data-editing={Boolean(editor)}
        className="grid gap-4 lg:data-[editing=true]:grid-cols-[minmax(0,1fr)_minmax(17rem,20rem)]"
      >
        <div className="order-2 min-w-0 self-start rounded-xl border border-line bg-white lg:order-first shadow-xs">
          <table
            ref={tableRef}
            id="catalog-table"
            tabIndex={-1}
            className="w-full table-fixed border-collapse text-left text-sm max-sm:block scroll-mt-28 rounded-t-xl sm:scroll-mt-20"
            role="table"
            aria-label="词条列表"
          >
            <thead
              className="border-b border-line bg-paper text-muted max-sm:sr-only sm:sticky sm:top-20 sm:z-20 sm:shadow-[0_1px_0_var(--color-line)]"
              role="rowgroup"
            >
              <tr role="row">
                <th
                  className="w-[36%] px-4 py-3 font-medium rounded-tl-xl text-xs"
                  scope="col"
                  role="columnheader"
                >
                  原文 / 语义
                </th>
                <th
                  className="px-4 py-3 font-medium text-xs"
                  scope="col"
                  role="columnheader"
                >
                  {label} 译文
                </th>
                <th
                  className="px-4 py-3 font-medium text-xs w-24 sm:max-lg:px-2"
                  scope="col"
                  role="columnheader"
                >
                  状态
                </th>
                <th
                  className="w-20 px-4 py-3 text-right font-medium rounded-tr-xl text-xs"
                  scope="col"
                  role="columnheader"
                >
                  操作
                </th>
              </tr>
            </thead>
            <tbody
              className="divide-y divide-line max-sm:block"
              role="rowgroup"
            >
              {pageRows.map(([id, message]) => {
                const status = translationStatus(
                  message,
                  locale,
                  revision?.translations[locale]?.[id],
                );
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
                      <div className="font-medium leading-6">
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
                        {label} 译文
                      </span>
                      {message.translations[locale] || (
                        <span className="text-muted">未填写</span>
                      )}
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
                          {message.references.length} 处引用
                        </div>
                      )}
                    </td>
                    <td
                      className="px-4 py-3 text-right align-top max-sm:p-0"
                      role="cell"
                    >
                      <button
                        type="button"
                        className="font-medium text-accent rounded-md px-2 py-1 hover:bg-accent-soft max-sm:min-h-9 max-sm:px-3"
                        disabled={busy || !locale || addingLocale}
                        onClick={() => edit({ id, message })}
                      >
                        编辑
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr className="max-sm:block" role="row">
                  <td
                    colSpan={4}
                    className="px-4 py-12 text-center text-muted max-sm:block"
                    role="cell"
                  >
                    {hasFilters
                      ? "没有符合筛选条件的词条。"
                      : "运行 pnpm i18n:sync 导入源码词条，或点击新增词条。"}
                    {hasFilters && (
                      <button
                        type="button"
                        className="mx-auto mt-3 block min-h-9 rounded-md px-3 font-medium text-accent hover:bg-accent-soft"
                        onClick={() => {
                          setQuery("");
                          setFilter("all");
                          setPage(1);
                        }}
                      >
                        清除筛选
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <footer
            data-paginated={pageCount > 1}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-b-xl border-t border-line bg-paper px-4 py-3 text-sm bottom-0 z-10 data-[paginated=true]:sticky max-sm:gap-y-2 max-sm:py-2"
          >
            <p
              className="text-muted tabular-nums max-sm:w-full"
              aria-live="polite"
            >
              {rows.length
                ? `第 ${startIndex + 1}–${endIndex} 条，共 ${rows.length} 条`
                : "共 0 条"}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:w-full max-sm:justify-between">
              <select
                aria-label="每页条数"
                className="min-h-10 rounded-lg border border-line bg-white px-2 py-2 text-sm"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size} 条/页
                  </option>
                ))}
              </select>
              {pageCount > 1 && (
                <nav
                  aria-label="词条分页"
                  className="flex items-center gap-1.5 sm:gap-2"
                >
                  <button
                    type="button"
                    className={secondaryButton}
                    aria-controls="catalog-table"
                    disabled={currentPage === 1}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    上一页
                  </button>
                  <span className="min-w-10 text-center text-muted tabular-nums whitespace-nowrap">
                    <span className="sr-only">第 </span>
                    {currentPage} / {pageCount}
                    <span className="sr-only"> 页</span>
                  </span>
                  <button
                    type="button"
                    className={secondaryButton}
                    aria-controls="catalog-table"
                    disabled={currentPage === pageCount}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    下一页
                  </button>
                </nav>
              )}
            </div>
          </footer>
        </div>
        {editor && (
          <MessageEditor
            key={editor.id ?? "new"}
            selection={editor}
            locale={locale}
            label={label}
            busy={busy}
            onClose={() => {
              setEditor(undefined);
              setError("");
            }}
            onSave={(draft) =>
              void update(
                {
                  action: "save",
                  id: editor.id,
                  draft: {
                    source: draft.source,
                    meaning: draft.meaning,
                    locale,
                    text: draft.translations[locale] ?? "",
                  },
                },
                "已保存词条",
              )
            }
            onManage={(id, action) =>
              void update(
                { action, id },
                {
                  archive: "已归档词条",
                  restore: "已恢复词条",
                  delete: "已删除词条",
                }[action],
              )
            }
          />
        )}
      </div>
    </main>
  );
}
