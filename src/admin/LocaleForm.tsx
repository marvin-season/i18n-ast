import { msg } from "@marvin-season/i18n-ast";
import { useAdminText } from "./text.ts";
import { Save } from "lucide-react";
import AdminDialog from "./AdminDialog.tsx";
import { field, primaryButton, dialogFooter } from "./styles.ts";

import type { LocaleDraft } from "@marvin-season/i18n-ast/admin";

export default function LocaleForm({
  busy,
  onSave,
  onClose,
  error,
}: {
  busy: boolean;
  error: string;
  onSave: (draft: LocaleDraft) => void;
  onClose: () => void;
}) {
  const t = useAdminText();
  return (
    <AdminDialog title={t(msg("新增语种"))} busy={busy} onClose={onClose}>
      <form
        aria-label={t(msg("新增语种"))}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const code = String(data.get("code")).trim();
          onSave({
            code,
            label: String(data.get("label")).trim(),
            formatLocale: String(data.get("formatLocale")).trim() || code,
          });
        }}
      >
        <fieldset
          disabled={busy}
          className="grid min-w-0 gap-4 p-5 text-sm sm:grid-cols-2"
        >
          <label className="grid min-w-0 flex-1 gap-1.5">
            {t(msg("语言代码"))}
            <input
              name="code"
              data-focus=""
              className={field}
              required
              placeholder="fr"
            />
          </label>
          <label className="grid min-w-0 flex-1 gap-1.5">
            {t(msg("显示名称"))}
            <input
              name="label"
              className={field}
              required
              placeholder="Français"
            />
          </label>
          <label className="grid min-w-0 flex-1 gap-1.5 sm:col-span-2">
            日期和金额格式（可选）
            <input name="formatLocale" className={field} placeholder="fr-FR" />
          </label>
        </fieldset>
        <footer className={dialogFooter}>
          {error && (
            <p role="alert" className="w-full break-words text-sm text-red-700">
              {error}
            </p>
          )}
          <button className={primaryButton} type="submit" disabled={busy}>
            <Save size={16} />
            {busy ? t(msg("保存中…")) : t(msg("保存语种"))}
          </button>
        </footer>
      </form>
    </AdminDialog>
  );
}
