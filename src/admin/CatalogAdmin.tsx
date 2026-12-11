import { useRef, useState } from "react";
import {
  manageMessage,
  publishCatalog,
  saveMessage,
  type Catalog,
  type Message,
} from "../i18n/catalog.ts";
import {
  canOpenFile,
  downloadCatalog,
  openCatalog,
  persistCatalog,
  type CatalogSession,
} from "./catalog-storage.ts";
import MessageEditor, { type EditorSelection } from "./MessageEditor.tsx";
import { field, primaryButton, secondaryButton } from "./styles.ts";

const emptyMessage: Message = {
  source: "",
  meaning: "",
  en: "",
  references: [],
  archived: false,
};
type Filter = "all" | "missing" | "translated" | "archived";

function translationStatus(message: Message, published: string | undefined) {
  if (message.archived) return "已归档";
  if (message.en && message.en === published) return "已发布";
  if (message.en || published) return "待发布";
  return "待翻译";
}

export default function CatalogAdmin() {
  const [session, setSession] = useState<CatalogSession>();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editor, setEditor] = useState<EditorSelection>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const messages = Object.entries(session?.catalog.messages ?? {});
  const revision = session?.catalog.revisions.at(-1);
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

  async function load(file?: File) {
    setBusy(true);
    setError("");
    try {
      const next = await openCatalog(file);
      setSession(next);
      setEditor(undefined);
      setNotice("已打开 " + next.fileName);
    } catch (failure) {
      if (failure instanceof DOMException && failure.name === "AbortError")
        return;
      setNotice("");
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(false);
    }
  }

  async function update(
    change: (catalog: Catalog) => Catalog,
    title: string,
    closeEditor = true,
  ) {
    if (!session) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const catalog = change(session.catalog);
      if (catalog === session.catalog) {
        setNotice("当前词库没有待发布的变更。");
        return;
      }
      setSession(await persistCatalog(session, catalog));
      if (closeEditor) setEditor(undefined);
      setNotice(
        session.handle ? title : title + "，请下载并替换项目中的词库文件。",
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
    <main className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <a
            href="./"
            className="text-sm font-medium text-accent underline-offset-4 hover:underline"
          >
            返回演示
          </a>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            词库管理
          </h1>
          {session && (
            <p className="mt-2 text-sm text-muted">
              {session.fileName} · 已发布 v{revision?.version ?? 0}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            className="hidden"
            accept=".json,application/json"
            aria-label="导入词库 JSON"
            onChange={(event) => {
              const selected = event.target.files?.[0];
              if (selected) void load(selected);
              event.target.value = "";
            }}
          />
          {canOpenFile && (
            <button
              type="button"
              className={secondaryButton}
              disabled={busy}
              onClick={() => void load()}
            >
              {session ? "重新打开词库" : "打开词库"}
            </button>
          )}
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            导入 JSON
          </button>
          {session && (
            <>
              <button
                type="button"
                className={secondaryButton}
                disabled={busy}
                onClick={() => downloadCatalog(session)}
              >
                下载词库
              </button>
              <button
                type="button"
                className={primaryButton}
                disabled={busy || Boolean(editor)}
                onClick={() =>
                  void update(
                    publishCatalog,
                    `已发布 v${(revision?.version ?? 0) + 1}`,
                    false,
                  )
                }
              >
                发布词库
              </button>
            </>
          )}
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

      {!session ? (
        <section className="py-12">
          <h2 className="text-lg font-semibold">打开项目词库</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            选择项目中的{" "}
            <code className="font-mono text-ink">catalog/messages.json</code>
            ，即可编辑译文并发布构建所用的版本。
            {canOpenFile
              ? "通过文件选择器打开后可以直接保存，也可以导入 JSON 后下载。"
              : "导入 JSON 后，下载更新后的词库并替换项目文件。"}
          </p>
        </section>
      ) : (
        <>
          <section
            aria-label="词条筛选"
            className="flex flex-wrap items-center gap-2 py-5"
          >
            <input
              type="search"
              aria-label="搜索原文、译文、语义或文件"
              placeholder="搜索文案、语义或路径"
              className={field + " min-w-48 max-w-sm flex-1"}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <select
              aria-label="翻译状态"
              className="rounded-md border border-line bg-white px-3 py-2 text-sm"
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
            <p className="text-sm text-muted sm:ml-auto">
              {rows.length} 条词条
            </p>
          </section>
          <div
            className={
              editor
                ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]"
                : "grid gap-4"
            }
          >
            <div className="order-2 min-w-0 self-start overflow-x-auto rounded-lg border border-line bg-white lg:order-first">
              <table className="w-full min-w-130 table-fixed border-collapse text-left text-sm">
                <thead className="border-b border-line bg-paper text-muted">
                  <tr>
                    <th className="w-[36%] px-4 py-3 font-medium" scope="col">
                      原文 / 语义
                    </th>
                    <th className="w-[33%] px-4 py-3 font-medium" scope="col">
                      英文译文
                    </th>
                    <th className="px-4 py-3 font-medium" scope="col">
                      状态
                    </th>
                    <th
                      className="w-20 px-4 py-3 text-right font-medium"
                      scope="col"
                    >
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map(([id, message]) => (
                    <tr
                      key={id}
                      className={editor?.id === id ? "bg-accent/5" : undefined}
                    >
                      <td className="px-4 py-3 align-top break-words whitespace-pre-wrap">
                        <div className="font-medium">{message.source}</div>
                        {message.meaning && (
                          <div className="mt-1 text-xs text-muted">
                            {message.meaning}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top break-words whitespace-pre-wrap">
                        {message.en || <span className="text-muted">—</span>}
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap text-muted">
                        {translationStatus(message, revision?.en[id])}
                        {message.references.length > 0 && (
                          <div className="mt-1 text-xs">
                            {message.references.length} 处引用
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right align-top">
                        <button
                          type="button"
                          className="font-medium text-accent underline-offset-4 hover:underline"
                          disabled={busy}
                          onClick={() => edit({ id, message })}
                        >
                          编辑
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!rows.length && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-12 text-center text-muted"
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
                    (catalog) => saveMessage(catalog, editor.id, draft),
                    "已保存词条",
                  )
                }
                onManage={(id, action) =>
                  void update(
                    (catalog) => manageMessage(catalog, id, action),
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
        </>
      )}
    </main>
  );
}
