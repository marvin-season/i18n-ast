"use client";

import { useState } from "react";
import { ArrowLeft, Download, Search } from "lucide-react";
import { useTranslation } from "@marvin-season/i18n-ast";
import {
  CatalogRequestError,
  createCatalogClient,
} from "@marvin-season/i18n-ast/admin";
import {
  saveMessage,
  serializeCatalog,
  type Catalog,
} from "@marvin-season/i18n-ast/catalog";
import catalog from "../../../catalog.json";
import locales from "../../../catalog/locales.json";
import { basePath, sitePath } from "../../lib/site/paths.ts";
import LanguageSelect from "../LanguageSelect.tsx";

const client =
  process.env.NODE_ENV === "development"
    ? createCatalogClient(basePath + "/api/catalog/")
    : undefined;
const targets = Object.entries(locales).filter(([code]) => code !== "zh");
const cls = String.raw;
const field = cls`min-h-10 rounded-lg border border-line bg-white px-3 py-2 text-sm`;

function download(data: Catalog) {
  const url = URL.createObjectURL(
    new Blob([serializeCatalog(data)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "catalog.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CatalogPage() {
  const { language, t } = useTranslation();
  const [snapshot, setSnapshot] = useState<{ base: Catalog; data: Catalog }>();
  // A hot update replaces the imported catalog, including changes from other tabs.
  const data =
    snapshot?.base === catalog ? snapshot.data : (catalog as Catalog);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [locale, setLocale] = useState(
    language === "zh" ? (targets[0]?.[0] ?? "") : language,
  );
  const [query, setQuery] = useState("");
  const [missing, setMissing] = useState(false);
  const [edit, setEdit] = useState<{
    id: string;
    text: string;
    version?: number;
  }>();
  const search = query.trim().toLowerCase();
  const entries = Object.entries(data.messages).filter(
    ([id, message]) =>
      id === edit?.id ||
      (!message.archived &&
        (!missing || !message.translations[locale]) &&
        [
          message.source,
          message.meaning,
          message.translations[locale],
          ...message.references.map((ref) => ref.file),
        ].some((value) => value?.toLowerCase().includes(search))),
  );

  async function beginEdit(id: string) {
    setBusy(true);
    setError("");
    try {
      const current = await client?.get(id);
      const message = current?.message ?? data.messages[id];
      setEdit({
        id,
        text: message.translations[locale] ?? "",
        version: current?.editVersion,
      });
    } catch {
      setError(t("无法读取本地词库，请刷新后重试。"));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!edit || busy) return;
    setBusy(true);
    setError("");
    const message = data.messages[edit.id];
    try {
      let updated: Catalog;
      if (client) {
        const page = await client.update(
          edit.id,
          {
            source: message.source,
            meaning: message.meaning,
            locale,
            text: edit.text,
          },
          edit.version!,
          { locale, editing: edit.id },
        );
        updated = { ...data, messages: { ...data.messages, ...page.messages } };
      } else {
        updated = saveMessage(data, edit.id, {
          ...message,
          translations: { ...message.translations, [locale]: edit.text },
        });
      }
      setSnapshot({ base: catalog as Catalog, data: updated });
      setEdit(undefined);
    } catch (reason) {
      const status =
        reason instanceof CatalogRequestError ? reason.status : undefined;
      if (!client || status === 422)
        setError(t("请检查占位符、标签和复数格式。"));
      else if (status === 409 || status === 410)
        setError(t("词库已更新，请复制译文后刷新页面。"));
      else setError(t("写入本地词库失败，请重试。"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-ink">
      <title>{t("词库管理") + " · i18n-ast"}</title>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex min-h-16 max-w-[1184px] flex-wrap items-center justify-between gap-4 px-5 py-2 sm:px-8">
          <a
            href={sitePath(language)}
            className="inline-flex min-h-10 items-center gap-2 text-sm font-medium hover:text-accent"
          >
            <ArrowLeft size={16} /> {t("返回首页")}
          </a>
          <LanguageSelect locales={locales} admin />
        </div>
      </header>
      <main className="mx-auto max-w-[1184px] px-5 py-9 text-sm sm:px-8 lg:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{t("词库管理")}</h1>
          <button
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover"
            disabled={!!edit || busy}
            onClick={() => download(data)}
          >
            <Download size={16} />
            {t("导出 JSON")}
          </button>
        </div>
        <p className="mt-3 text-muted">
          {client
            ? t("保存后将写入本地 SQLite，开发站点会自动更新。")
            : t("仅供测试，修改不会在官网生效。离开或刷新前请导出 JSON。")}
        </p>
        {!edit && error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <fieldset
          disabled={!!edit || busy}
          className="flex min-w-0 flex-wrap items-center gap-4 py-6"
        >
          <label className="relative min-w-40 flex-1">
            <Search size={16} className="absolute top-3 left-3 text-muted" />
            <input
              type="search"
              className={field + " w-full pl-9"}
              aria-label={t("搜索词条")}
              placeholder={t("搜索词条")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <select
            className={field}
            aria-label={t("目标语种")}
            value={locale}
            onChange={(event) => setLocale(event.target.value)}
          >
            {!locale && <option value="">{t("暂无目标语种")}</option>}
            {targets.map(([code, option]) => (
              <option key={code} value={code}>
                {option.label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={missing}
              onChange={(event) => setMissing(event.target.checked)}
            />
            {t("待翻译")}
          </label>
        </fieldset>
        <div className="divide-y divide-line rounded-lg border border-line">
          <div className="hidden grid-cols-2 gap-6 bg-paper px-5 py-3 font-medium sm:grid">
            <span>{t("原文 · 简体中文")}</span>
            <span>{t("译文")}</span>
          </div>
          {!entries.length && (
            <p role="status" className="p-8 text-center text-muted">
              {t("没有符合筛选条件的词条。")}
            </p>
          )}
          {entries.map(([id, message]) => (
            <div
              key={id}
              className="grid gap-3 px-5 py-4 leading-6 [overflow-wrap:anywhere] sm:grid-cols-2 sm:gap-6"
            >
              <div>
                <p lang="zh" className="font-medium">
                  {message.source}
                </p>
                {message.meaning && <p>{message.meaning}</p>}
                {message.references.map((ref) => (
                  <p
                    key={ref.file + ":" + ref.line + ":" + ref.column}
                    className="mt-1 font-mono text-xs text-muted"
                  >
                    {ref.file}:{ref.line}:{ref.column}
                  </p>
                ))}
              </div>
              {edit?.id === id ? (
                <div>
                  <textarea
                    autoFocus
                    disabled={busy}
                    aria-label={t("译文")}
                    className={field + " w-full"}
                    rows={3}
                    lang={locale}
                    value={edit.text}
                    onChange={(event) => {
                      setEdit({ ...edit, text: event.target.value });
                      setError("");
                    }}
                  />
                  {error && (
                    <p role="alert" className="text-red-700">
                      {error}
                    </p>
                  )}
                  <div className="flex justify-end gap-4">
                    <button
                      className="min-h-10"
                      disabled={busy}
                      onClick={() => {
                        setEdit(undefined);
                        setError("");
                      }}
                    >
                      {t("取消")}
                    </button>
                    <button
                      className="min-h-10 font-medium text-accent"
                      disabled={busy}
                      onClick={save}
                    >
                      {t("保存词条")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <p lang={locale} className="whitespace-pre-wrap">
                    {message.translations[locale] || "—"}
                  </p>
                  <button
                    className="shrink-0 text-accent hover:underline"
                    disabled={!!edit || busy || !locale}
                    onClick={() => beginEdit(id)}
                  >
                    {t("编辑")}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
