import { msg } from "@marvin-season/i18n-ast";
import { useAdminText } from "./text.ts";
import PublishDialog from "./PublishDialog.tsx";
import {
  publicationChanges,
  type Preview,
} from "@marvin-season/i18n-ast/admin";
import { defaultLocale } from "@marvin-season/i18n-ast/admin";
import LocaleForm from "./LocaleForm.tsx";

import { useContext, useEffect, useRef, useState } from "react";
import { CatalogRequest } from "./request.ts";

import type { CatalogAction, CatalogView } from "@marvin-season/i18n-ast/admin";
import MessageEditor, { type EditorSelection } from "./MessageEditor.tsx";
export type Filter = "all" | "missing" | "translated" | "pending" | "archived";
export function useCatalog(
  initial: CatalogView,
  initialLocale = "",
  onPublication?: (next: CatalogView) => void,
  scope = "",
) {
  const t = useAdminText();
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
      setError(t(msg("读取发布差异失败，请重试。")));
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
  const choice = onPublication ? initialLocale : selected;
  const locale = targets.includes(choice) ? choice : targets[0];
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
      q: scope || query,
      locale: locale ?? "",
      filter: scope ? "all" : filter,
      page: String(scope ? 1 : page),
      size: String(scope ? 50 : pageSize),
    });
  const [loaded, setLoaded] = useState(!onPublication ? url : "");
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
          if (!controller.signal.aborted)
            setError(t(msg("加载失败，请刷新词库。")));
        }
      },
      query ? 180 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loading, url, query, request, t]);

  function goToPage(nextPage: number, focusTable = true) {
    setPage(nextPage);
    if (focusTable) tableRef.current?.focus({ preventScroll: true });
    tableRef.current?.scrollIntoView({ block: "start" });
  }

  async function update(command?: CatalogAction, title = t(msg("已刷新词库"))) {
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
        if (!latest.ok) throw new Error(t(msg("读取最新词库失败，请重试。")));
        const next: CatalogView = await latest.json();
        setCatalog(next);
        if (editor) {
          if (
            !Object.hasOwn(next.locales, editor.locale) ||
            (editor.id && !next.messages[editor.id])
          ) {
            setRemoved(true);
            throw new Error(
              t(msg("该词条或语种已移除，请复制本地草稿后关闭。")),
            );
          }
          setSelected(editor.locale);
        }
        setPublishing(undefined);
        throw new Error(t(msg("词库已有更新，已读取最新内容。请核对后重试。")));
      }
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        throw new Error(failure?.error ?? t(msg("词库请求失败，请重试。")));
      }
      const next: CatalogView = await response.json();
      setCatalog(next);
      setLoaded(url);
      if (
        onPublication &&
        (command?.action === "addLocale" ||
          command?.action === "release" ||
          (command?.action === "publish" &&
            next.revision?.version !== revision?.version))
      ) {
        onPublication(next);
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
            ? t(msg("已发布")) + " v" + next.revision?.version
            : t(msg("当前词库没有待发布的变更。"))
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

  const dialogs = (
    <>
      {" "}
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
              t(msg("已恢复为")) + " v" + (publishing.version + 1),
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
              t(msg("已新增语种")) + " · " + draft.label,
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
              t(msg("已保存草稿")) + " · " + label,
            )
          }
          onManage={(id, action) =>
            void update(
              { action, id },
              {
                archive: t(msg("已归档词条")),
                restore: t(msg("已恢复词条")),
                delete: t(msg("已删除词条")),
              }[action],
            )
          }
        />
      )}
    </>
  );
  return {
    publishing,
    setError,
    setNotice,
    active,
    query,
    setQuery,
    filter,
    setFilter,
    setPage,
    pageSize,
    setPageSize,
    editor,
    busy,
    tableRef,
    showPreview,
    count,
    addingLocale,
    setAddingLocale,
    setSelected,
    targets,
    locale,
    label,
    revision,
    paging,
    filled,
    hasFilters,
    total,
    pageCount,
    currentPage,
    startIndex,
    pageRows,
    endIndex,
    loading,
    goToPage,
    update,
    edit,
    dialogs,
    catalog,
  };
}
