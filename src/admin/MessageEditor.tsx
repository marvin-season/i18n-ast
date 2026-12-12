import { useState } from "react";
import type { Message } from "../i18n/catalog.ts";
import { field, primaryButton, secondaryButton } from "./styles.ts";

export type EditorSelection = { id?: string; message: Message };

export default function MessageEditor({
  selection,
  locale,
  label,
  busy,
  onSave,
  onManage,
  onClose,
}: {
  selection: EditorSelection;
  locale: string;
  label: string;
  busy: boolean;
  onSave: (draft: Message) => void;
  onManage: (id: string, action: "archive" | "restore" | "delete") => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(selection.message);
  const hasReferences = selection.message.references.length > 0;
  const id = selection.id;

  return (
    <aside
      id="message-editor"
      className="min-w-0 self-start rounded-xl border border-line bg-white p-4 sm:p-5 shadow-xs lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto"
      aria-labelledby="editor-title"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h2
          id="editor-title"
          className="text-lg font-semibold tracking-tight scroll-mt-28 sm:scroll-mt-20"
          tabIndex={-1}
        >
          {id ? "编辑词条" : "新增词条"}
        </h2>
        <button
          type="button"
          className="text-sm text-muted hover:text-ink rounded-md px-2 py-1 hover:bg-paper"
          onClick={onClose}
          disabled={busy}
        >
          关闭
        </button>
      </div>
      <form
        className="mt-5 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(draft);
        }}
      >
        <label className="block space-y-1.5 text-sm font-medium">
          <span className="block">原文 · 简体中文</span>
          <textarea
            className={field + " leading-6"}
            rows={2}
            required
            readOnly={hasReferences}
            value={draft.source}
            onChange={(event) =>
              setDraft({ ...draft, source: event.target.value })
            }
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          <span className="block">语义</span>
          <input
            className={field}
            readOnly={hasReferences}
            value={draft.meaning}
            onChange={(event) =>
              setDraft({ ...draft, meaning: event.target.value })
            }
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          <span className="block">{label} 译文</span>
          <textarea
            className={field + " leading-6"}
            rows={3}
            lang={locale}
            value={draft.translations[locale] ?? ""}
            onChange={(event) =>
              setDraft({
                ...draft,
                translations: {
                  ...draft.translations,
                  [locale]: event.target.value,
                },
              })
            }
          />
        </label>
        {hasReferences && (
          <div className="border-t border-line pt-3">
            <h3 className="text-sm font-medium">源码引用</h3>
            <ul className="mt-2 space-y-1 text-xs break-all text-muted">
              {selection.message.references.map(({ file, line, column }) => (
                <li key={`${file}:${line}:${column}`} className="font-mono">
                  {file}:{line}:{column}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
          <button type="submit" className={primaryButton} disabled={busy}>
            保存词条
          </button>
          {id && !hasReferences && (
            <>
              <button
                type="button"
                className={secondaryButton}
                disabled={busy}
                onClick={() =>
                  onManage(id, draft.archived ? "restore" : "archive")
                }
              >
                {draft.archived ? "恢复" : "归档"}
              </button>
              <button
                type="button"
                className="px-2 py-2 text-sm font-medium text-red-700 hover:underline"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("删除这条词条？已发布版本仍会保留。"))
                    onManage(id, "delete");
                }}
              >
                删除词条
              </button>
            </>
          )}
        </div>
      </form>
    </aside>
  );
}
