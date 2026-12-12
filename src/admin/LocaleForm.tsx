import { field, primaryButton, secondaryButton } from "./styles.ts";

import type { LocaleDraft } from "../i18n/config.ts";

export default function LocaleForm({
  busy,
  onSave,
  onClose,
}: {
  busy: boolean;
  onSave: (draft: LocaleDraft) => void;
  onClose: () => void;
}) {
  return (
    <form
      aria-label="新增语种"
      className="flex flex-wrap items-end gap-3 border-b border-line py-4 text-sm"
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
      <label className="grid min-w-36 flex-1 gap-1.5">
        语言代码
        <input name="code" className={field} required placeholder="fr" />
      </label>
      <label className="grid min-w-36 flex-1 gap-1.5">
        显示名称
        <input name="label" className={field} required placeholder="Français" />
      </label>
      <label className="grid min-w-44 flex-1 gap-1.5">
        日期和金额格式（可选）
        <input name="formatLocale" className={field} placeholder="fr-FR" />
      </label>
      <div className="flex gap-2">
        <button className={primaryButton} disabled={busy} type="submit">
          保存语种
        </button>
        <button
          className={secondaryButton}
          disabled={busy}
          type="button"
          onClick={onClose}
        >
          取消
        </button>
      </div>
    </form>
  );
}
