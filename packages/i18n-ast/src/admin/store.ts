import {
  mergeExtraction,
  type Catalog,
  type ExtractedMessage,
} from "../catalog/index.ts";
import {
  CatalogConflict,
  type CatalogAdapter,
  type CatalogState,
} from "./adapter.ts";
import { preview } from "./changes.ts";
import { commandSchema, change } from "./commands.ts";
import { createHandlers } from "./handlers.ts";
import { resolveLocales, type LocalePresets } from "./locales.ts";
import { queryPage } from "./query.ts";
import type { CatalogAction, CatalogEntry, CatalogView } from "./types.ts";

export function createCatalogStore(
  adapter: CatalogAdapter,
  presets: LocalePresets,
) {
  const configured = resolveLocales(presets);

  function view({ catalog, editVersion }: CatalogState): CatalogView {
    return {
      locales: structuredClone(configured),
      editVersion,
      messages: catalog.messages,
      revision: catalog.revisions.at(-1),
    };
  }

  async function readCatalog() {
    return prepare(await adapter.read());
  }

  function prepare(current?: CatalogState): CatalogState {
    return {
      catalog: current?.catalog ?? {
        schemaVersion: 2,
        messages: {},
        revisions: [],
      },
      editVersion: current?.editVersion ?? 0,
    };
  }

  async function updateCatalog(
    apply: (catalog: Catalog) => Catalog,
    expected?: number,
  ) {
    const previous = await adapter.read();
    const version = previous?.editVersion ?? 0;
    if (expected !== undefined && expected !== version)
      throw new CatalogConflict();
    const state = prepare(previous);
    const catalog = apply(state.catalog);
    if (
      previous &&
      catalog.revisions === previous.catalog.revisions &&
      JSON.stringify(catalog.messages) ===
        JSON.stringify(previous.catalog.messages)
    )
      return state;
    const next = {
      catalog,
      editVersion: previous || expected !== undefined ? version + 1 : 0,
    };
    if (!(await adapter.compareAndSet(previous?.editVersion, next)))
      throw new CatalogConflict();
    return next;
  }

  async function read() {
    return view(await readCatalog());
  }

  async function getEntry(id: string): Promise<CatalogEntry | undefined> {
    const { catalog, editVersion } = await readCatalog();
    if (!Object.hasOwn(catalog.messages, id)) return;
    return { id, message: catalog.messages[id], editVersion };
  }

  async function catalogPage(params?: URLSearchParams) {
    return queryPage(await read(), params);
  }

  async function previewPublication(targetVersion?: number) {
    const data = await readCatalog();
    const current = view(data);
    const target = data.catalog.revisions.find(
      (r) => r.version === targetVersion,
    );
    if (targetVersion !== undefined && !target)
      throw new RangeError("历史版本不存在。");
    return {
      version: current.revision?.version ?? 0,
      editVersion: data.editVersion,
      rows: preview(current, target),
      target: target?.version,
    };
  }

  async function executeCatalogAction(
    action: CatalogAction,
    editVersion: number,
  ) {
    const { command } = commandSchema.parse({ command: action, editVersion });
    return updateCatalog(
      (catalog) => change(catalog, configured, command),
      editVersion,
    );
  }

  return {
    read,
    readCatalog,
    getEntry,
    catalogPage,
    previewPublication,
    executeCatalogAction,
    catalogHandlers: createHandlers({
      read,
      getEntry,
      previewPublication,
      executeCatalogAction,
      view,
    }),
    sync: (sources: Map<string, ExtractedMessage>) =>
      updateCatalog((catalog) => mergeExtraction(catalog, sources)),
    updateCatalog,
  };
}
