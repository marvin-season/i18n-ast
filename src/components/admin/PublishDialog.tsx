import { msg } from "@marvin-season/i18n-ast";
import { useAdminText } from "./text.ts";
import { Upload } from "lucide-react";
import AdminDialog from "./AdminDialog.tsx";
import type { Preview } from "@marvin-season/i18n-ast/admin";
import { dialogFooter, primaryButton, secondaryButton } from "./styles.ts";

export default function PublishDialog({
  data,
  onCompare,
  busy,
  error,
  onClose,
  onPublish,
}: {
  data: Preview;
  onCompare: (version: number) => void;
  busy: boolean;
  error: string;
  onClose: () => void;
  onPublish: () => void;
}) {
  const t = useAdminText();
  const { rows: changes, target, version } = data;
  return (
    <AdminDialog
      title={
        target
          ? t(msg("版本历史")) + " · v" + version
          : t(msg("发布全部语种的变更"))
      }
      busy={busy}
      onClose={onClose}
    >
      <div className="px-5 py-4">
        {target && (
          <label className="flex items-center gap-2 text-sm mb-3">
            {t(msg("对比版本"))}
            <select
              className="border border-line rounded-lg p-2"
              disabled={busy}
              value={target}
              onChange={(e) => onCompare(Number(e.target.value))}
            >
              {Array.from({ length: version - 1 }, (_, i) => (
                <option key={i} value={version - i - 1}>
                  v{version - i - 1}
                </option>
              ))}
            </select>
          </label>
        )}
        {changes.map((row) => (
          <details key={row.code} className="border-b border-line py-3 text-sm">
            <summary className="cursor-pointer">
              <strong>
                {row.label} · {row.code}
              </strong>
              <span className="block mt-1 text-muted tabular-nums">
                {t(msg("新增"))} {row.added} · {t(msg("修改"))} {row.changed} ·{" "}
                {t(msg("移除"))} {row.removed}
                {!target && " · " + t(msg("缺译")) + " " + row.missing}
              </span>
            </summary>
            {!row.details.length && (
              <p className="mt-2 text-muted">{t(msg("无差异"))}</p>
            )}
            {row.details.map((item) => (
              <div key={item.id} className="mt-3 break-words space-y-1">
                <p className="font-medium">
                  {item.reason} · {item.source}{" "}
                  {item.meaning && "（" + item.meaning + "）"}
                </p>
                {item.before && (
                  <p className="text-muted whitespace-pre-wrap">
                    v{version} · {item.before}
                  </p>
                )}
                <p className="whitespace-pre-wrap">
                  {item.after
                    ? (target ? "v" + target : t(msg("草稿"))) +
                      " · " +
                      item.after
                    : t(msg("回退")) + " · " + item.source}
                </p>
                {item.references.map((ref) => (
                  <p
                    className="text-xs font-mono text-muted"
                    key={JSON.stringify(ref)}
                  >
                    {ref.file}:{ref.line}:{ref.column}
                  </p>
                ))}
              </div>
            ))}
          </details>
        ))}
        {changes.some((change) => change.removed > 0) && (
          <p className="mt-3 text-sm text-red-700">
            {t(msg("移除的译文将回退到内置译文或原文。"))}
          </p>
        )}
      </div>
      <footer className={dialogFooter}>
        {error && (
          <p role="alert" className="w-full break-words text-sm text-red-700">
            {error}
          </p>
        )}
        <button className={secondaryButton} disabled={busy} onClick={onClose}>
          {t(msg("取消"))}
        </button>
        <button
          className={primaryButton}
          disabled={busy || (!target && !changes.some((c) => c.total))}
          onClick={() => {
            if (
              !target ||
              window.confirm(
                t(msg("恢复此版本？草稿和历史记录将保留。")) + " v" + target,
              )
            )
              onPublish();
          }}
        >
          <Upload size={16} />
          {busy
            ? t(msg("发布中…"))
            : target
              ? t(msg("恢复为")) + " v" + (version + 1)
              : t(msg("确认发布"))}
        </button>
      </footer>
    </AdminDialog>
  );
}
