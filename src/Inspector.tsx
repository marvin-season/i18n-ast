import { useState, useEffect } from "react";
import { useTranslation } from "@marvin-season/i18n-ast";
import { useCatalog, type Filter } from "./admin/useCatalog.tsx";
import type { DemoProps } from "./app/DemoPage.tsx";
import { useRouter } from "./navigation.ts";
import {
  History,
  Languages,
  Plus,
  Pencil,
  RefreshCw,
  Upload,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { iconButton, primaryButton, field } from "./admin/styles.ts";
import { defaults } from "./site-copy.ts";
function Refresh({ version }: { version: number }) {
  const router = useRouter();
  useEffect(() => {
    router.refresh();
  }, [version, router]);
  return null;
}
export default function Inspector({
  language,
  scene,
  localeOptions,
  onPublication,
}: DemoProps & { language: string; scene: string }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const [target, setTarget] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (location.hash === "#catalog")
      requestAnimationFrame(() => {
        setAll(true);
        document.getElementById("catalog")?.scrollIntoView();
      });
  }, []);
  const c = useCatalog(
    {
      locales: localeOptions,
      editVersion: 0,
      messages: {},
      revision: undefined,
    },
    target || language,
    (next) => {
      if (onPublication) onPublication();
      else setRefresh(next.editVersion);
    },
    all ? "" : scene,
  );
  const { locale, loading, busy, revision } = c;
  const version = revision?.version ?? 0;
  const disabled = busy || loading;
  return (
    <section
      id="catalog"
      className="min-w-0 border-line py-5 text-sm max-lg:border-t lg:border-l lg:pl-8"
    >
      {refresh > 0 && !onPublication && <Refresh version={refresh} />}
      <div className="flex flex-wrap items-center gap-x-4 border-b border-line">
        {[false, true].map((value) => (
          <button
            key={String(value)}
            aria-pressed={all === value}
            className="border-b-2 border-transparent py-3 text-muted aria-pressed:border-emerald-700 aria-pressed:font-bold aria-pressed:text-emerald-800"
            onClick={() => setAll(value)}
          >
            {value ? t("全部词条") : t("当前示例")}
          </button>
        ))}
        <select
          className="ml-auto max-w-36 py-2"
          aria-label={t("目标语种")}
          value={locale ?? ""}
          disabled={busy}
          onChange={(e) => {
            setTarget(e.target.value);
            c.setPage(1);
          }}
        >
          {!locale && <option value="">{t("暂无目标语种")}</option>}
          {c.targets.map((code) => (
            <option value={code} key={code}>
              {c.catalog.locales[code].label}
            </option>
          ))}
        </select>
      </div>
      {all && (
        <div className="flex gap-2 pt-3">
          <input
            className={field}
            type="search"
            placeholder={t("搜索词条")}
            value={c.query}
            onChange={(e) => {
              c.setQuery(e.target.value);
              c.setPage(1);
            }}
          />
          <select
            className="max-w-32"
            aria-label={t("筛选")}
            value={c.filter}
            onChange={(e) => {
              c.setFilter(e.target.value as Filter);
              c.setPage(1);
            }}
          >
            <option value="all">{t("全部词条")}</option>
            <option value="missing">{t("待翻译")}</option>
            <option value="translated">{t("已填写")}</option>
            <option value="pending">{t("待发布")}</option>
            <option value="archived">{t("已归档")}</option>
          </select>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1 py-3">
        <button
          title={t("新增语种")}
          className={iconButton}
          disabled={disabled}
          onClick={() => c.setAddingLocale(true)}
        >
          <Languages size={16} />
        </button>
        <button
          title={t("新增词条")}
          className={iconButton}
          disabled={disabled || !locale}
          onClick={() =>
            c.edit({
              message: {
                source: "",
                meaning: "",
                translations: {},
                references: [],
                archived: false,
              },
            })
          }
        >
          <Plus size={16} />
        </button>
        <button
          title={t("刷新词库")}
          className={iconButton}
          disabled={busy}
          onClick={() => void c.update()}
        >
          <RefreshCw size={16} />
        </button>
        <button
          title={t("版本历史")}
          className={iconButton + " w-auto px-2"}
          disabled={disabled || version < 2}
          onClick={() => void c.showPreview(version - 1)}
        >
          <History size={16} /> v{version}
        </button>
        <button
          className={primaryButton + " ml-auto"}
          disabled={disabled}
          onClick={() => void c.showPreview()}
        >
          <Upload size={16} />
          {t("发布词库")}
          {c.count > 0 && " · " + c.count}
        </button>
      </div>
      {c.dialogs}
      <div
        key={all ? "all" : scene}
        aria-busy={loading}
        className="max-h-96 divide-y divide-line overflow-y-auto border-y border-line"
      >
        {loading ? (
          <p className="py-6 text-center">…</p>
        ) : !c.pageRows.length ? (
          <p className="py-6 text-center">{t("暂无词条")}</p>
        ) : (
          c.pageRows.map(([id, message]) => {
            const draft = message.translations[locale],
              published = revision?.translations[locale]?.[id];
            const pending = draft !== published;
            const fallback = defaults[locale]?.[id];
            return (
              <button
                key={id}
                disabled={disabled || !locale}
                onClick={() => c.edit({ id, message })}
                className="grid w-full grid-cols-[1fr_1fr_auto] items-center gap-3 py-3 text-left hover:bg-paper"
              >
                <span lang="zh">
                  {message.source}
                  <small className="block text-muted">{message.meaning}</small>
                </span>
                <span lang={locale} className="text-accent">
                  {draft || fallback || "—"}
                  <small className="block text-muted">
                    {message.archived
                      ? t("已归档")
                      : pending
                        ? t("待发布")
                        : published
                          ? t("已发布")
                          : fallback
                            ? t("内置译文")
                            : t("待翻译")}
                  </small>
                </span>
                <Pencil size={15} />
              </button>
            );
          })
        )}
      </div>
      {all && c.pageCount > 1 && (
        <div className="flex items-center justify-end gap-3 py-2">
          <button
            title={t("上一页")}
            disabled={disabled || c.currentPage === 1}
            className={iconButton}
            onClick={() => c.setPage(c.currentPage - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          {c.currentPage} / {c.pageCount}
          <button
            title={t("下一页")}
            className={iconButton}
            disabled={disabled || c.currentPage >= c.pageCount}
            onClick={() => c.setPage(c.currentPage + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
