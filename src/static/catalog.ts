import { openDB, type DBSchema } from "idb";
import {
  manageMessage,
  mergeExtraction,
  publishCatalog,
  saveMessage,
  type Catalog,
  type ExtractedMessage,
} from "@marvin-season/i18n-ast/catalog";
import {
  preview,
  type CatalogAction,
  type CatalogView,
  type LocaleOptions,
} from "@marvin-season/i18n-ast/admin";
import type { RequestCatalog } from "../admin/request.ts";
import { queryPage, suggestions } from "./query.ts";

type State = { catalog: Catalog; locales: LocaleOptions; editVersion: number };
interface Database extends DBSchema {
  catalogs: { key: string; value: State };
}

function canonical(value: string) {
  const [code] = Intl.getCanonicalLocales(value.trim());
  if (
    !code ||
    !Intl.DateTimeFormat.supportedLocalesOf(code).length ||
    !Intl.NumberFormat.supportedLocalesOf(code).length
  )
    throw new Error("不支持的语言代码：" + value);
  return code;
}

function apply(state: State, command: CatalogAction) {
  const { catalog, locales } = state;
  switch (command.action) {
    case "addLocale": {
      const { label, code, formatLocale } = command.draft;
      const key = canonical(code);
      if (Object.hasOwn(locales, key)) throw new Error("语种已存在：" + key);
      if (!label.trim()) throw new Error("请输入语种显示名称。");
      locales[key] = {
        label: label.trim(),
        formatLocale: canonical(formatLocale || key),
      };
      break;
    }
    case "save": {
      const { source, meaning, locale, text } = command.draft;
      if (locale === "zh" || !Object.hasOwn(locales, locale))
        throw new Error("请选择已配置的目标语种。");
      const existing = command.id ? catalog.messages[command.id] : undefined;
      state.catalog = saveMessage(catalog, command.id, {
        source,
        meaning,
        translations: { ...existing?.translations, [locale]: text },
        references: [],
        archived: false,
      });
      break;
    }
    case "publish":
      state.catalog = publishCatalog(catalog);
      break;
    case "release": {
      const target = catalog.revisions[command.version - 1];
      if (!target || target === catalog.revisions.at(-1))
        throw new Error("请选择历史版本。");
      catalog.revisions.push({
        ...target,
        version: catalog.revisions.length + 1,
      });
      break;
    }
    default:
      state.catalog = manageMessage(catalog, command.id, command.action);
  }
  state.editVersion++;
}

function view({ catalog, locales, editVersion }: State): CatalogView {
  return {
    locales,
    editVersion,
    messages: catalog.messages,
    revision: catalog.revisions.at(-1),
  };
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
  const tx = db.transaction("catalogs", "readwrite");
  const previous = await tx.store.get("current");
  const catalog = mergeExtraction(
    previous?.catalog ?? { schemaVersion: 2, messages: {}, revisions: [] },
    sources,
  );
  const locales = { ...previous?.locales, ...configured };
  if (
    !previous ||
    JSON.stringify([catalog.messages, locales]) !==
      JSON.stringify([previous.catalog.messages, previous.locales])
  ) {
    await tx.store.put(
      {
        catalog,
        locales,
        editVersion: previous ? previous.editVersion + 1 : 0,
      },
      "current",
    );
  }
  await tx.done;

  async function read() {
    const state = await db.get("catalogs", "current");
    if (!state) throw new Error("请刷新页面重新加载词库。");
    return view(state);
  }

  const request: RequestCatalog = async (url, init) => {
    const params = new URL(url, "https://localhost").searchParams;
    if (init?.method === "POST") {
      const { command, editVersion } = JSON.parse(String(init.body));
      const write = db.transaction("catalogs", "readwrite");
      const state = await write.store.get("current");
      if (!state || state.editVersion !== editVersion)
        return Response.json({}, { status: 409 });
      try {
        apply(state, command);
      } catch (error) {
        return Response.json(
          { error: (error as Error).message },
          { status: 422 },
        );
      }
      await write.store.put(state, "current");
      await write.done;
      return Response.json(queryPage(view(state), params));
    }
    const state = await db.get("catalogs", "current");
    if (!state) return Response.json({}, { status: 404 });
    const current = view(state);
    if (params.has("preview")) {
      const target = state.catalog.revisions[Number(params.get("target")) - 1];
      if (params.has("target") && !target)
        return Response.json({}, { status: 404 });
      return Response.json({
        version: current.revision?.version ?? 0,
        editVersion: current.editVersion,
        rows: preview(current, target),
        target: target?.version,
      });
    }
    if (params.has("candidates"))
      return Response.json(
        suggestions(
          current,
          params.get("candidates")!,
          params.get("locale") ?? "",
        ),
      );
    return Response.json(queryPage(current, params));
  };
  return { request, read, close: () => db.close() };
}
