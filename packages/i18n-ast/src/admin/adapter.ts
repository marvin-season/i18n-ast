import type { Catalog } from "../catalog/index.ts";

export type CatalogState = {
  catalog: Catalog;
  editVersion: number;
};

export interface CatalogAdapter {
  read(): Promise<CatalogState | undefined>;
  /** Atomically insert when expected is undefined, or replace the matching version. Return false on conflict. */
  compareAndSet(
    expected: number | undefined,
    next: CatalogState,
  ): Promise<boolean>;
}

export class CatalogConflict extends Error {
  constructor() {
    super("词库已有更新，请刷新后再试。");
  }
}
