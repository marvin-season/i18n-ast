import { Upload } from "lucide-react";
import AdminDialog from "./AdminDialog.tsx";
import type { publicationChanges } from "./changes.ts";
import { dialogFooter, primaryButton, secondaryButton } from "./styles.ts";

export default function PublishDialog({
  changes,
  busy,
  error,
  onClose,
  onPublish,
}: {
  changes: ReturnType<typeof publicationChanges>;
  busy: boolean;
  error: string;
  onClose: () => void;
  onPublish: () => void;
}) {
  return (
    <AdminDialog title="发布全部语种的变更" busy={busy} onClose={onClose}>
      <div className="px-5 py-4">
        <table className="w-full table-fixed text-right text-sm tabular-nums">
          <thead className="text-muted">
            <tr>
              <th className="w-2/5 py-2 text-left font-medium">语种</th>
              <th className="font-medium">新增</th>
              <th className="font-medium">修改</th>
              <th className="font-medium">移除</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {changes.map(({ code, label, added, changed, removed }) => (
              <tr key={code}>
                <th
                  scope="row"
                  className="py-3 text-left font-medium break-words"
                >
                  {label} <span className="text-xs text-muted">{code}</span>
                </th>
                <td>{added}</td>
                <td>{changed}</td>
                <td className={removed ? "text-red-700" : undefined}>
                  {removed}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {changes.some((change) => change.removed > 0) && (
          <p className="mt-3 text-sm text-red-700">
            移除的译文将在发布后回退到中文。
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
          取消
        </button>
        <button className={primaryButton} disabled={busy} onClick={onPublish}>
          <Upload size={16} />
          {busy ? "发布中…" : "确认发布"}
        </button>
      </footer>
    </AdminDialog>
  );
}
