import { Archive, ArchiveRestore, Trash2, Save } from "lucide-react";
import AdminDialog, { dirty } from "./AdminDialog.tsx";
import type { Message } from "../i18n/catalog.ts";
import {
  dialogFooter,
  field,
  primaryButton,
  secondaryButton,
} from "./styles.ts";

export type EditorSelection = { id?: string; message: Message };

export default function MessageEditor({
  selection,
  locale,
  label,
  busy,
  onSave,
  onManage,
  onClose,
  error,
  published,
  latest,
}: {
  selection: EditorSelection;
  error?: string;
  published?: string;
  latest?: Message;
  locale: string;
  label: string;
  busy: boolean;
  onSave: (draft: Message) => void;
  onManage: (id: string, action: "archive" | "restore" | "delete") => void;
  onClose: () => void;
}) {
  const draft = selection.message;
  const current = latest ?? draft;
  const hasReferences = current.references.length > 0;
  const conflict = current.translations[locale] !== draft.translations[locale];
  const id = selection.id;

  return (
    <AdminDialog
      title={id ? "编辑词条" : "新增词条"}
      busy={busy}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          if (
            conflict &&
            data.get("text") !== (current.translations[locale] ?? "") &&
            !window.confirm("该语种的译文已被修改，确定覆盖最新草稿吗？")
          )
            return;
          const source = String(data.get("source"));
          const meaning = String(data.get("meaning"));
          const text = String(data.get("text"));
          if (
            id &&
            (source !== draft.source || meaning.trim() !== draft.meaning) &&
            Object.keys(current.translations).length &&
            !window.confirm(
              "修改原文或语义会生成新词条，未更新的各语种译文将被清空。确定继续吗？",
            )
          )
            return;
          onSave({
            ...draft,
            source,
            meaning,
            translations: { ...draft.translations, [locale]: text },
          });
        }}
      >
        <fieldset disabled={busy} className="min-w-0 space-y-4 p-5">
          <label className="block space-y-1.5 text-sm font-medium">
            <span className="block">原文 · 简体中文</span>
            <textarea
              className={field + " leading-6"}
              rows={2}
              required
              readOnly={hasReferences}
              name="source"
              defaultValue={draft.source}
              data-focus={!id || undefined}
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span className="block">语义</span>
            <input
              className={field}
              readOnly={hasReferences}
              name="meaning"
              defaultValue={draft.meaning}
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span className="block">{label} 译文</span>
            <textarea
              className={field + " leading-6"}
              rows={3}
              lang={locale}
              name="text"
              defaultValue={draft.translations[locale] ?? ""}
              data-focus={!!id || undefined}
            />
          </label>
          {conflict && (
            <div className="break-words text-sm text-amber-800">
              <p className="text-xs">最新草稿</p>
              <p className="mt-1 whitespace-pre-wrap" lang={locale}>
                {current.translations[locale] || "已清空"}
              </p>
            </div>
          )}
          {published && published !== draft.translations[locale] && (
            <div className="text-sm text-muted">
              <p className="text-xs">当前已发布</p>
              <p className="mt-1 whitespace-pre-wrap break-words" lang={locale}>
                {published}
              </p>
            </div>
          )}
          {hasReferences && (
            <div className="border-t border-line pt-3">
              <h3 className="text-sm font-medium">源码引用</h3>
              <ul className="mt-2 space-y-1 text-xs break-all text-muted">
                {current.references.map(({ file, line, column }) => (
                  <li key={`${file}:${line}:${column}`} className="font-mono">
                    {file}:{line}:{column}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </fieldset>
        <footer className={dialogFooter}>
          {error && (
            <p role="alert" className="w-full break-words text-sm text-red-700">
              {error}
            </p>
          )}
          {id && !hasReferences && (
            <div className="mr-auto flex items-center gap-2">
              <button
                type="button"
                className={secondaryButton}
                disabled={busy}
                onClick={(event) => {
                  if (
                    dirty(event.currentTarget.form!) &&
                    !window.confirm("确定放弃未保存的修改吗？")
                  )
                    return;
                  onManage(id, current.archived ? "restore" : "archive");
                }}
              >
                {current.archived ? (
                  <ArchiveRestore size={16} />
                ) : (
                  <Archive size={16} />
                )}
                {current.archived ? "恢复" : "归档"}
              </button>
              <button
                type="button"
                title="删除词条"
                aria-label="删除词条"
                className="grid size-10 place-items-center rounded-lg text-red-700 hover:bg-red-50"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      "删除此词条及所有语种的草稿？此操作无法撤销，已发布的历史版本会保留。",
                    )
                  )
                    onManage(id, "delete");
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
          <button type="submit" className={primaryButton} disabled={busy}>
            <Save size={16} />
            {busy ? "处理中…" : "保存词条"}
          </button>
        </footer>
      </form>
    </AdminDialog>
  );
}
