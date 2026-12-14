"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import type { ExtractedMessage } from "@marvin-season/i18n-ast/catalog";
import type { CatalogView, LocaleOptions } from "@marvin-season/i18n-ast/admin";
import { CatalogRequest } from "../catalog-request.ts";
import { openCatalog } from "../catalog.ts";
import { withSiteCopy } from "../site-copy.ts";

type CatalogStore = Awaited<ReturnType<typeof openCatalog>>;

type SiteValue = {
  revision: number;
  localeOptions: LocaleOptions;
  view: CatalogView;
};

const SiteContext = createContext<SiteValue | null>(null);
const PathContext = createContext("");

export function useSitePathname() {
  return useContext(PathContext);
}

export function useSite() {
  const value = useContext(SiteContext);
  if (!value) throw new Error("页面尚未接上词库。");
  return value;
}

function catalogName() {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return "i18n-ast:" + (base ? base.replace(/\/$/, "") + "/" : "/");
}

function browserPath() {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  let path = location.pathname;
  if (base && path.startsWith(base)) path = path.slice(base.length) || "/";
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path.startsWith("/") ? path : "/" + path;
}

function isShell(path: string) {
  return path === "/404" || path === "/_not-found" || path === "/404.html";
}

function subscribeToPath() {
  return () => {};
}

function useBrowserPath() {
  return useSyncExternalStore(subscribeToPath, browserPath, () => "");
}

export function SiteProvider({
  sources,
  configured,
  children,
}: {
  sources: [string, ExtractedMessage][];
  configured: LocaleOptions;
  children: ReactNode;
}) {
  const routed = usePathname() || "/";
  const browser = useBrowserPath();
  const pathname = isShell(routed) ? browser : routed;
  const router = useRouter();
  const locale = pathname.split("/")[1] ?? "";
  const [failure, setFailure] = useState<string>();
  const failed = failure === locale;
  const [state, setState] = useState<{
    locale: string;
    view: CatalogView;
    request: CatalogStore["request"];
  }>();

  useEffect(() => {
    if (!locale) return;
    let active = true;
    let close = () => {};
    openCatalog(catalogName(), new Map(sources), configured)
      .then(async (store) => {
        close = store.close;
        if (!active) {
          store.close();
          return;
        }
        const view = await store.read();
        if (!active) return;
        if (!Object.hasOwn(view.locales, locale)) {
          if (locale !== "zh") router.replace("/zh");
          return;
        }
        document.documentElement.lang = locale;
        setFailure(undefined);
        setState({ locale, view, request: store.request });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (active) setFailure(locale);
      });
    return () => {
      active = false;
      close();
    };
  }, [configured, locale, router, sources]);

  const messages = useMemo(() => {
    if (!state) return {};
    return withSiteCopy(
      Object.fromEntries(
        Object.keys(state.view.locales).map((code) => [
          code,
          code === "zh"
            ? Object.fromEntries(
                sources.map(([id, message]) => [id, message.source]),
              )
            : (state.view.revision?.translations[code] ?? {}),
        ]),
      ),
    );
  }, [sources, state]);

  if (!pathname) return null;
  if (!locale) return children;
  if (failed)
    return (
      <p role="alert">
        无法加载本地词库，请检查浏览器的 IndexedDB 权限和可用空间后刷新。
      </p>
    );
  if (!state) return null;
  return (
    <PathContext.Provider value={pathname}>
      <SiteContext.Provider
        value={{
          revision: state.view.revision?.version ?? 0,
          localeOptions: state.view.locales,
          view: state.view,
        }}
      >
        <CatalogRequest.Provider value={state.request}>
          <TranslationProvider initialLocale={state.locale} messages={messages}>
            {children}
          </TranslationProvider>
        </CatalogRequest.Provider>
      </SiteContext.Provider>
    </PathContext.Provider>
  );
}
