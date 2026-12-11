import {
  parseCatalog,
  serializeCatalog,
  type Catalog,
} from "../i18n/catalog.ts";

interface CatalogFileHandle {
  getFile(): Promise<File>;
  createWritable(options: {
    mode: "exclusive";
  }): Promise<FileSystemWritableFileStream>;
}

const filePicker = (
  window as Window & {
    showOpenFilePicker?: (options: {
      types: Array<{ description: string; accept: Record<string, string[]> }>;
    }) => Promise<CatalogFileHandle[]>;
  }
).showOpenFilePicker?.bind(window);

export const canOpenFile = Boolean(filePicker);

export type CatalogSession = {
  catalog: Catalog;
  fileName: string;
  baseline: string;
  handle?: CatalogFileHandle;
};

export async function openCatalog(file?: File): Promise<CatalogSession> {
  const handle = file
    ? undefined
    : (
        await filePicker?.({
          types: [
            {
              description: "词库 JSON",
              accept: { "application/json": [".json"] },
            },
          ],
        })
      )?.[0];

  const selected = file ?? (await handle?.getFile());
  if (!selected) throw new Error("请选择词库文件。");
  const baseline = await selected.text();
  return {
    catalog: parseCatalog(baseline),
    fileName: selected.name,
    baseline,
    handle,
  };
}

export async function persistCatalog(
  session: CatalogSession,
  catalog: Catalog,
): Promise<CatalogSession> {
  const handle = session.handle;
  if (!handle) return { ...session, catalog };
  const baseline = serializeCatalog(catalog);
  const writable = await handle.createWritable({ mode: "exclusive" });
  try {
    if ((await (await handle.getFile()).text()) !== session.baseline) {
      throw new Error(
        "磁盘上的词库已有更新，请重新打开文件。当前表单仍保留输入。",
      );
    }
    await writable.write(baseline);
    await writable.close();
  } catch (error) {
    await writable.abort().catch(() => {});
    throw error;
  }
  return { ...session, catalog, baseline };
}

export function downloadCatalog(session: CatalogSession) {
  const url = URL.createObjectURL(
    new Blob([serializeCatalog(session.catalog)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = session.fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
