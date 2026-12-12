const cls = String.raw;

export const secondaryButton = cls`rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-medium enabled:hover:bg-paper min-h-10 whitespace-nowrap inline-flex items-center justify-center gap-2`;
export const primaryButton = cls`rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-white enabled:hover:bg-accent-hover min-h-10 whitespace-nowrap inline-flex items-center justify-center gap-2`;
export const field = cls`w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm read-only:bg-paper min-h-10 placeholder:text-muted`;
export const statusLabel = cls`inline-flex items-center gap-1.5 text-xs font-medium before:size-1.5 before:shrink-0 before:rounded-full before:bg-current data-[status=published]:text-emerald-800 data-[status=pending]:text-amber-800 rounded-full bg-paper px-1.5 py-0.5 data-[status=published]:bg-emerald-50 data-[status=pending]:bg-amber-50`;
export const dialogFooter = cls`sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-white px-5 py-4`;
export const iconButton = cls`inline-grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-white text-muted enabled:hover:bg-accent-soft enabled:hover:text-accent`;
