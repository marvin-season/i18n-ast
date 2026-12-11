"use client";

import Link from "next/link";
import { useState } from "react";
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
  en: "",
  references: [],
  archived: false,
};
type Filter = "all" | "missing" | "translated" | "archived";

function translationStatus(message: Message, published: string | undefined) {
  if (message.archived) return { state: "archived", text: "已归档" };
  if (message.en && message.en === published)
    return { state: "published", text: "已发布" };
  if (message.en || published) return { state: "pending", text: "待发布" };
  return { state: "missing", text: "待翻译" };
}

export default function CatalogAdmin({ initial }: { initial: CatalogView }) {
  const [catalog, setCatalog] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editor, setEditor] = useState<EditorSelection>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const messages = Object.entries(catalog.messages);
  const revision = catalog.revision;
  const needle = query.trim().toLowerCase();
  const rows = messages.filter(([, message]) => {
    if (filter === "archived" ? !message.archived : message.archived)
      return false;
    if (filter === "missing" && message.en) return false;
    if (filter === "translated" && !message.en) return false;
    return [
      message.source,
      message.en,
      message.meaning,
      ...message.references.map(({ file }) => file),
    ].some((value) => value.toLowerCase().includes(needle));
  });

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
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            词库管理
          </h1>
          <p className="mt-2 text-sm text-muted tabular-nums">
            已发布 v{revision?.version ?? 0}
          </p>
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
            className={primaryButton}
            disabled={busy || Boolean(editor)}
            onClick={() => void update({ action: "publish" })}
          >
            发布词库
          </button>
        </div>
      </header>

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
        className="flex flex-wrap items-center gap-2 py-5"
      >
        <input
          type="search"
          aria-label="搜索原文、译文、语义或文件"
          placeholder="搜索文案、语义或路径"
          className={field + " min-w-0 sm:max-w-sm flex-1 max-sm:flex-none"}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label="翻译状态"
          className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm min-w-0 max-sm:flex-1 min-h-10"
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
        >
          <option value="all">全部活跃词条</option>
          <option value="missing">待翻译 · 英文</option>
          <option value="translated">已填写 · 英文</option>
          <option value="archived">已归档</option>
        </select>
        <button
          type="button"
          className={secondaryButton}
          disabled={busy}
          onClick={() => edit({ message: emptyMessage })}
        >
          新增词条
        </button>
        <p className="text-sm text-muted sm:ml-auto tabular-nums max-sm:w-full max-sm:pt-1">
          {rows.length} 条词条
        </p>
      </section>
      <div
        className={
          editor
            ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,20rem)]"
            : "grid gap-4"
        }
      >
        <div className="order-2 min-w-0 self-start rounded-xl border border-line bg-white lg:order-first shadow-xs">
          <table
            className="w-full table-fixed border-collapse text-left text-sm max-sm:block"
            role="table"
            aria-label="词条列表"
          >
            <thead
              className="border-b border-line bg-paper/70 text-muted max-sm:sr-only"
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
                  className="w-[33%] px-4 py-3 font-medium text-xs"
                  scope="col"
                  role="columnheader"
                >
                  英文译文
                </th>
                <th
                  className="px-4 py-3 font-medium text-xs"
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
              {rows.map(([id, message]) => {
                const status = translationStatus(message, revision?.en[id]);
                return (
                  <tr
                    key={id}
                    className={`max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-y-2 max-sm:px-4 max-sm:py-3 max-sm:first:rounded-t-xl max-sm:last:rounded-b-xl ${editor?.id === id ? "bg-accent-soft" : "hover:bg-paper/60"}`}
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
                        英文译文
                      </span>
                      {message.en || <span className="text-muted">—</span>}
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
                        disabled={busy}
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
                    {needle || filter !== "all"
                      ? "没有符合筛选条件的词条。"
                      : "运行 pnpm i18n:sync 导入源码词条，或点击新增词条。"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {editor && (
          <MessageEditor
            key={editor.id ?? "new"}
            selection={editor}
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
                    en: draft.en,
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
