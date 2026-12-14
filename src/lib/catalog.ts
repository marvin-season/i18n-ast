import { openDB, type DBSchema } from "idb";
import type { ExtractedMessage } from "@marvin-season/i18n-ast/catalog";
import {
  CatalogConflict,
  createCatalogStore,
  type CatalogState,
  type LocaleOptions,
} from "@marvin-season/i18n-ast/admin";
import type { RequestCatalog } from "./catalog-request.ts";

interface Database extends DBSchema {
  catalogs: { key: string; value: CatalogState };
}

export async function openCatalog(
  name: string,
  sources: Map<string, ExtractedMessage>,
  configured: LocaleOptions,
) {
  const db = await openDB<Database>(name, 1, {
    upgrade(db) {
      db.createObjectStore("catalogs");
    },
  });
  const store = createCatalogStore(
    {
      read: () => db.get("catalogs", "current"),
      async compareAndSet(expected, next) {
        const tx = db.transaction("catalogs", "readwrite");
        const current = await tx.store.get("current");
        const matches = current?.editVersion === expected;
        if (matches) await tx.store.put(next, "current");
        await tx.done;
        return matches;
      },
    },
    configured,
  );
  try {
    await store.sync(sources).catch((error) => {
      if (error instanceof CatalogConflict) return store.sync(sources);
      throw error;
    });
  } catch (error) {
    db.close();
    throw error;
  }
  const request: RequestCatalog = (url, init) => {
    const req = new Request(new URL(url, "https://localhost"), init);
    return req.method === "POST"
      ? store.catalogHandlers.POST(req)
      : store.catalogHandlers.GET(req);
  };
  return { request, read: store.read, close: () => db.close() };
}
