"use client";

import {
  History,
  ArrowLeft,
  RefreshCw,
  Plus,
  Search,
  Upload,
  Languages,
  Pencil,
  X,
} from "lucide-react";
import PublishDialog from "./PublishDialog.tsx";
import {
  publicationChanges,
  type Preview,
} from "@marvin-season/i18n-ast/admin";
import { defaultLocale } from "@marvin-season/i18n-ast/admin";
import LocaleForm from "./LocaleForm.tsx";
import Link from "../navigation.ts";
import { useContext, useEffect, useRef, useState } from "react";
import { CatalogRequest } from "./request.ts";
import type { Message } from "@marvin-season/i18n-ast/catalog";
import type { CatalogAction, CatalogView } from "@marvin-season/i18n-ast/admin";
import MessageEditor, { type EditorSelection } from "./MessageEditor.tsx";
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
type Filter = "all" | "missing" | "translated" | "pending" | "archived";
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

export default function CatalogAdmin({
  initial,
  embedded = false,
  initialLocale = "",
}: {
  initial: CatalogView;
  embedded?: boolean;
  initialLocale?: string;
}) {
  const Container = embedded ? "section" : "main";
  const Heading = embedded ? "h2" : "h1";
  const request = useContext(CatalogRequest);
  const [catalog, setCatalog] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editor, setEditor] = useState<
    EditorSelection & { locale: string; label: string }
  >();
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const tableRef = useRef<HTMLTableElement>(null);

  const [publishing, setPublishing] = useState<Preview>();
  async function showPreview(target?: number) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await request(
        "/api/catalog?preview=1" + (target ? "&target=" + target : ""),
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error();
      setPublishing(await response.json());
    } catch {
      setError("读取发布差异失败，请重试。");
    } finally {
      setBusy(false);
    }
  }
  const changes = catalog.paging ? [] : publicationChanges(catalog);
  const count =
    catalog.paging?.pending ??
    changes.reduce((sum, change) => sum + change.total, 0);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const [addingLocale, setAddingLocale] = useState(false);
  const [selected, setSelected] = useState(initialLocale);
  const targets = Object.keys(catalog.locales).filter(
    (code) => code !== defaultLocale,
  );
  const locale = targets.includes(selected) ? selected : targets[0];
  const label = catalog.locales[locale]?.label;
  const messages = Object.entries(catalog.messages);
  const revision = catalog.revision;
  const paging = catalog.paging;
  const active = messages.filter(([, m]) => !m.archived);
  const filled =
    paging?.filled ?? active.filter(([, m]) => m.translations[locale]).length;
  const hasFilters = Boolean(query.trim()) || filter !== "all";
  const total = paging?.total ?? active.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = paging?.page ?? page;
  const startIndex = (currentPage - 1) * pageSize;
  const pageRows = paging
    ? paging.ids.map((id) => [id, catalog.messages[id]] as const)
    : active.slice(startIndex, startIndex + pageSize);
  const endIndex = startIndex + pageRows.length;
  const url =
    "/api/catalog?" +
    new URLSearchParams({
      q: query,
      locale: locale ?? "",
      filter,
      page: String(page),
      size: String(pageSize),
    });
  const [loaded, setLoaded] = useState(url);
  const loading = url !== loaded;
  useEffect(() => {
    if (!loading) return;
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const res = await request(url, {
            cache: "no-store",
            signal: controller.signal,
          });
          if (!res.ok) throw new Error();
          const data: CatalogView = await res.json();
          if (!controller.signal.aborted) {
            setCatalog(data);
            setLoaded(url);
            setError("");
          }
        } catch {
          if (!controller.signal.aborted) setError("加载失败，请刷新词库。");
        }
      },
      query ? 180 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loading, url, query, request]);

  function goToPage(nextPage: number, focusTable = true) {
    setPage(nextPage);
    if (focusTable) tableRef.current?.focus({ preventScroll: true });
    tableRef.current?.scrollIntoView({ block: "start" });
  }

  async function update(command?: CatalogAction, title = "已刷新词库") {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const response = await request(
        url,
        command
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                editVersion: publishing?.editVersion ?? catalog.editVersion,
                command,
              }),
            }
          : { cache: "no-store" },
      );
      if (response.status === 409 || (editor && response.status === 410)) {
        const latest = await request(
          editor?.id ? url + "&editing=" + encodeURIComponent(editor.id) : url,
          { cache: "no-store" },
        );
        if (!latest.ok) throw new Error("读取最新词库失败，请重试。");
        const next: CatalogView = await latest.json();
        setCatalog(next);
        if (editor) {
          if (
            !Object.hasOwn(next.locales, editor.locale) ||
            (editor.id && !next.messages[editor.id])
          ) {
            setRemoved(true);
            throw new Error("该词条或语种已移除，请复制本地草稿后关闭。");
          }
          setSelected(editor.locale);
        }
        setPublishing(undefined);
        throw new Error("词库已有更新，已读取最新内容。请核对后重试。");
      }
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        throw new Error(failure?.error ?? "词库请求失败，请重试。");
      }
      const next: CatalogView = await response.json();
      setCatalog(next);
      setLoaded(url);
      if (
        embedded &&
        (command?.action === "addLocale" ||
          command?.action === "release" ||
          (command?.action === "publish" &&
            next.revision?.version !== revision?.version))
      ) {
        window.location.reload();
      }
      setPublishing(undefined);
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
    setNotice("");
    setRemoved(false);
    setEditor({ ...selection, locale, label });
  }

  return (
    <Container
      lang="zh"
      className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10"
    >
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5 sm:pb-6">
        <div>
          {!embedded && (
            <Link
              href="/"
              className="text-sm font-medium text-accent underline-offset-4 hover:underline inline-flex items-center gap-1.5"
            >
              <ArrowLeft size={16} />
              返回演示
            </Link>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <Heading className="text-2xl font-semibold">词库管理</Heading>
            <p className="text-sm text-muted tabular-nums rounded-full border border-line bg-white px-2.5 py-1">
              已发布 v{revision?.version ?? 0}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:justify-end">
          <button
            type="button"
            className={iconButton}
            disabled={busy}
            aria-label="刷新词库"
            title="刷新词库"
            onClick={() => void update()}
          >
            <RefreshCw
              size={16}
              className={
                busy && !editor && !addingLocale && !publishing
                  ? "animate-spin"
                  : undefined
              }
            />
          </button>
          <button
            type="button"
            className={secondaryButton}
            disabled={busy || !locale}
            onClick={() => edit({ message: emptyMessage })}
          >
            <Plus size={16} />
            新增词条
          </button>
          <button
            type="button"
            className={secondaryButton}
            disabled={busy || !revision || revision.version < 2}
            onClick={() => void showPreview((revision?.version ?? 1) - 1)}
          >
            <History size={16} />
            版本历史
          </button>
          <button
            type="button"
            className={primaryButton}
            disabled={busy}
            title="查看全部语种的变更和缺译"
            onClick={() => void showPreview()}
          >
            <Upload size={16} />
            发布词库{count > 0 && " · " + count}
          </button>
        </div>
      </header>
      {publishing && (
        <PublishDialog
          data={publishing}
          onCompare={showPreview}
          busy={busy}
          error={error}
          onClose={() => {
            setPublishing(undefined);
            setError("");
          }}
          onPublish={() =>
            void update(
              publishing.target
                ? { action: "release", version: publishing.target }
                : { action: "publish" },
              "已恢复为 v" + (publishing.version + 1),
            )
          }
        />
      )}
      {addingLocale && (
        <LocaleForm
          busy={busy}
          error={error}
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
        <p
          role="status"
          className="fixed top-4 left-1/2 z-40 max-w-[90vw] -translate-x-1/2 rounded-lg bg-ink px-4 py-2 text-sm break-words text-white shadow-md pointer-events-none"
        >
          {notice}
        </p>
      )}
      {error && !editor && !addingLocale && !publishing && (
        <p
          role="alert"
          className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm break-words text-red-800"
        >
          {error}
        </p>
      )}

      <section
        aria-label="词条筛选"
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3 sm:gap-3 sticky top-0 z-30 bg-paper sm:h-20 sm:grid-cols-[minmax(0,auto)_minmax(9rem,1fr)_auto] sm:py-0"
      >
        <div className="col-span-2 flex min-w-0 items-center gap-2 sm:col-span-1">
          <Languages size={18} className="shrink-0 text-muted" />
          <select
            aria-label="目标语种"
            className={field + " min-w-0 flex-1 sm:max-w-44"}
            disabled={busy || !locale}
            value={locale ?? ""}
            onChange={(event) => {
              setSelected(event.target.value);
              setQuery("");
              setFilter("all");
              goToPage(1, false);
            }}
          >
            {!locale && <option value="">暂无目标语种</option>}
            {targets.map((code) => (
              <option key={code} value={code}>
                {catalog.locales[code].label} · {code}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={secondaryButton}
            aria-label="新增语种"
            title="新增语种"
            disabled={busy}
            onClick={() => {
              setError("");
              setNotice("");
              setAddingLocale(true);
            }}
          >
            <Plus size={16} />
            新增语种
          </button>
          {locale && (
            <span className="shrink-0 text-xs text-muted tabular-nums hidden lg:inline">
              已填写 {filled}/{paging?.active ?? active.length}
            </span>
          )}
        </div>
        <div className="relative min-w-0">
          <Search
            size={16}
            className="pointer-events-none absolute top-3 left-3 text-muted"
          />
          <input
            type="search"
            disabled={busy}
            aria-label="搜索原文、译文、语义或文件"
            placeholder="搜索原文、译文、语义或文件"
            className={
              field +
              " min-w-0 pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
            }
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
              if (
                tableRef.current &&
                tableRef.current.getBoundingClientRect().top < 0
              )
                tableRef.current.scrollIntoView({ block: "start" });
            }}
          />
          {query && (
            <button
              type="button"
              aria-label="清空搜索"
              title="清空搜索"
              className="absolute top-0 right-0 grid size-10 place-items-center text-muted hover:text-ink"
              onClick={(event) => {
                event.currentTarget.parentElement
                  ?.querySelector("input")
                  ?.focus();
                setQuery("");
                goToPage(1, false);
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <select
          aria-label="翻译状态"
          disabled={busy}
          className={field}
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value as Filter);
            goToPage(1, false);
          }}
        >
          <option value="all">全部活跃词条</option>
          <option value="missing">待翻译</option>
          <option value="pending">待发布</option>
          <option value="translated">已填写</option>
          <option value="archived">已归档</option>
        </select>
      </section>
      <div>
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
                  className="px-4 py-3 font-medium text-xs truncate"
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
                        className="font-medium text-accent rounded-md px-2 py-1 hover:bg-accent-soft max-sm:min-h-9 max-sm:px-3 inline-grid place-items-center size-10"
                        aria-label={"编辑 · " + message.source}
                        title="编辑词条"
                        disabled={loading || busy || !locale || addingLocale}
                        onClick={() => edit({ id, message })}
                      >
                        <Pencil size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!total && (
                <tr className="max-sm:block" role="row">
                  <td
                    colSpan={4}
                    className="px-4 py-12 text-center text-muted max-sm:block"
                    role="cell"
                  >
                    {hasFilters ? "没有符合筛选条件的词条。" : "暂无词条。"}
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
              {total
                ? `第 ${startIndex + 1}–${endIndex} 条，共 ${total} 条`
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
                    disabled={busy || loading || currentPage === 1}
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
                    disabled={busy || loading || currentPage === pageCount}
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
            error={error}
            published={
              editor.id
                ? revision?.translations[editor.locale]?.[editor.id]
                : undefined
            }
            latest={editor.id ? catalog.messages[editor.id] : undefined}
            selection={editor}
            locale={editor.locale}
            label={editor.label}
            removed={removed}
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
                    locale: editor.locale,
                    text: draft.translations[editor.locale] ?? "",
                  },
                },
                "已保存草稿 · " + label,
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
    </Container>
  );
}
