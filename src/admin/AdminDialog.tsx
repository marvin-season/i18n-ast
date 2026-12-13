import { msg } from "@marvin-season/i18n-ast";
import { useAdminText } from "./text.ts";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export default function AdminDialog({
  title,
  busy,
  onClose,
  children,
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useAdminText();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-focus]")?.focus();
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty(dialog)) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);

  function close() {
    if (
      !busy &&
      (!dirty(ref.current!) ||
        window.confirm(t(msg("有未保存的修改，确定放弃吗？"))))
    )
      onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl rounded-xl bg-white text-ink shadow-xl backdrop:bg-ink/35 overscroll-contain"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-white px-5 py-3">
        <h2 id="dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        <button
          type="button"
          aria-label={t(msg("关闭"))}
          title={t(msg("关闭"))}
          className="grid size-9 place-items-center rounded-lg text-muted hover:bg-paper"
          disabled={busy}
          onClick={close}
        >
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function dirty(dialog: HTMLElement) {
  return Array.from(
    dialog.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input,textarea",
    ),
  ).some((input) => input.value !== input.defaultValue);
}
