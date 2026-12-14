import { msg } from "@marvin-season/i18n-ast";
import { defaults } from "../../lib/site-copy.ts";
import { useAdminText } from "./text.ts";
import type { Candidate } from "@marvin-season/i18n-ast/admin";
import { useContext, useRef, useState, useEffect } from "react";
import { CatalogRequest } from "../../lib/catalog-request.ts";
import { Copy, Archive, ArchiveRestore, Trash2, Save } from "lucide-react";
import AdminDialog, { dirty } from "./AdminDialog.tsx";
import type { Message } from "@marvin-season/i18n-ast/catalog";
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
  removed,
}: {
  selection: EditorSelection;
  error?: string;
  published?: string;
  latest?: Message;
  removed?: boolean;
  locale: string;
  label: string;
  busy: boolean;
  onSave: (draft: Message) => void;
  onManage: (id: string, action: "archive" | "restore" | "delete") => void;
  onClose: () => void;
}) {
  const t = useAdminText();
  const [copyStatus, setCopyStatus] = useState("");
  const draft = selection.message;
  const current = latest ?? draft;
  const hasReferences = current.references.length > 0;
  const conflict = current.translations[locale] !== draft.translations[locale];
  const id = selection.id;
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [suggestions, setSuggestions] = useState<Candidate[]>([]);
  const request = useContext(CatalogRequest);
  useEffect(() => {
    if (!id || removed || draft.translations[locale]) return;
    const controller = new AbortController();
    request("/api/catalog?" + new URLSearchParams({ candidates: id, locale }), {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : []))
      .then(setSuggestions)
      .catch(() => {});
    return () => controller.abort();
  }, [id, locale, removed, draft, request]);

  return (
    <AdminDialog
      title={id ? t(msg("编辑词条")) : t(msg("新增词条"))}
      busy={busy}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (removed) return;
          const form = event.currentTarget;
          const data = new FormData(form);
          if (
            conflict &&
            data.get("text") !== (current.translations[locale] ?? "") &&
            !window.confirm(
              t(msg("该语种的译文已被修改，确定覆盖最新草稿吗？")),
            )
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
              t(
                msg(
                  "修改原文或语义会生成新词条，未更新的各语种译文将被清空。确定继续吗？",
                ),
              ),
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
            <span className="block">{t(msg("原文 · 简体中文"))}</span>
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
            <span className="block">{t(msg("语义"))}</span>
            <input
              className={field}
              readOnly={hasReferences}
              name="meaning"
              defaultValue={draft.meaning}
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span className="block">
              {label} {t(msg("译文"))}
            </span>
            <textarea
              className={field + " leading-6"}
              rows={3}
              lang={locale}
              name="text"
              ref={textRef}
              defaultValue={
                draft.translations[locale] ??
                (id ? defaults[locale]?.[id] : "") ??
                ""
              }
              data-focus={!!id || undefined}
            />
          </label>
          {draft.source.includes("{{count}}") && (
            <details className="text-sm text-muted">
              <summary className="cursor-pointer">
                {t(msg("复数格式"))} ·{" "}
                {new Intl.PluralRules(locale)
                  .resolvedOptions()
                  .pluralCategories.join(" / ")}
              </summary>
              <pre className="mt-2 whitespace-pre-wrap">
                {"@plural\\none {{count}} item\\nother {{count}} items".replaceAll(
                  "\\n",
                  "\n",
                )}
              </pre>
            </details>
          )}
          {!removed && suggestions.length > 0 && (
            <details className="text-sm" open>
              <summary className="cursor-pointer">
                {t(msg("相似词条"))} · {suggestions.length}
              </summary>
              {suggestions.map((item) => (
                <div key={item.id} className="mt-2 break-words">
                  <p className="text-muted">
                    {item.archived ? t(msg("已归档")) : t(msg("活跃"))} ·{" "}
                    {item.source} {item.meaning && "（" + item.meaning + "）"}
                  </p>
                  <p lang={locale}>{item.text}</p>
                  <button
                    type="button"
                    className="text-accent py-1"
                    onClick={() => {
                      const input = textRef.current!;
                      if (
                        input.value &&
                        !window.confirm(t(msg("替换当前输入？")))
                      )
                        return;
                      input.value = item.text;
                      input.focus();
                    }}
                  >
                    {t(msg("使用此译文"))}
                  </button>
                </div>
              ))}
            </details>
          )}
          {conflict && (
            <div className="break-words text-sm text-amber-800">
              <p className="text-xs">{t(msg("最新草稿"))}</p>
              <p className="mt-1 whitespace-pre-wrap" lang={locale}>
                {current.translations[locale] || t(msg("已清空"))}
              </p>
            </div>
          )}
          {published && published !== draft.translations[locale] && (
            <div className="text-sm text-muted">
              <p className="text-xs">{t(msg("当前已发布"))}</p>
              <p className="mt-1 whitespace-pre-wrap break-words" lang={locale}>
                {published}
              </p>
            </div>
          )}
          {hasReferences && (
            <div className="border-t border-line pt-3">
              <h3 className="text-sm font-medium">{t(msg("源码引用"))}</h3>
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
          {removed && (
            <button
              type="button"
              className={secondaryButton}
              onClick={async (event) => {
                const data = new FormData(event.currentTarget.form!);
                try {
                  await navigator.clipboard.writeText(
                    [
                      data.get("source"),
                      data.get("meaning"),
                      label + " · " + locale,
                      data.get("text"),
                    ].join("\n"),
                  );
                  setCopyStatus(t(msg("已复制")));
                } catch {
                  setCopyStatus(t(msg("复制失败，请手动复制")));
                }
              }}
            >
              <Copy size={16} />
              {copyStatus || t(msg("复制本地草稿"))}
            </button>
          )}
          {id && !hasReferences && !removed && (
            <div className="mr-auto flex items-center gap-2">
              <button
                type="button"
                className={secondaryButton}
                disabled={busy}
                onClick={(event) => {
                  if (
                    dirty(event.currentTarget.form!) &&
                    !window.confirm(t(msg("有未保存的修改，确定放弃吗？")))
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
                {current.archived ? t(msg("恢复")) : t(msg("归档"))}
              </button>
              <button
                type="button"
                title={t(msg("删除词条"))}
                aria-label={t(msg("删除词条"))}
                className="grid size-10 place-items-center rounded-lg text-red-700 hover:bg-red-50"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      t(
                        msg(
                          "删除此词条及所有语种的草稿？此操作无法撤销，已发布的历史版本会保留。",
                        ),
                      ),
                    )
                  )
                    onManage(id, "delete");
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
          <button
            type="submit"
            className={primaryButton}
            disabled={busy || removed}
          >
            <Save size={16} />
            {busy ? t(msg("处理中…")) : t(msg("保存词条"))}
          </button>
        </footer>
      </form>
    </AdminDialog>
  );
}
