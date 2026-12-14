import { createRoot } from "react-dom/client";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import type { ExtractedMessage } from "@marvin-season/i18n-ast/catalog";
import locales from "../../catalog/locales.json";
import App from "../App.tsx";
import CatalogPage from "../CatalogPage.tsx";
import Cart from "../app/examples/cart/Cart.tsx";
import Meeting from "../app/examples/meeting/Meeting.tsx";
import { CatalogRequest } from "../admin/request.ts";
import { openCatalog } from "./catalog.ts";
import "../styles.css";
import { withSiteCopy } from "../site-copy.ts";

declare const __SOURCES__: [string, ExtractedMessage][];
const root = createRoot(document.getElementById("root")!);

async function start() {
  const sources = new Map(__SOURCES__);
  const store = await openCatalog(
    "i18n-ast:" + new URL(".", location.href).pathname,
    sources,
    locales,
  );
  async function render() {
    const view = await store.read();
    const path = new URLSearchParams(location.search).get("page") || "/zh";
    if (path === "/admin") {
      location.replace("?page=/zh/admin");
      return;
    }
    const [, code, section, example] = (path === "/" ? "/zh" : path).split("/");
    if (!code || !Object.hasOwn(view.locales, code)) {
      location.replace("?page=/zh");
      return;
    }
    if (location.hash === "#catalog" && section !== "admin") {
      location.replace("?page=/" + code + "/admin");
      return;
    }
    document.documentElement.lang = code;
    const Page =
      example === "cart" ? Cart : example === "meeting" ? Meeting : App;
    const messages = Object.fromEntries(
      Object.keys(view.locales).map((locale) => [
        locale,
        locale === "zh"
          ? Object.fromEntries([...sources].map(([id, m]) => [id, m.source]))
          : (view.revision?.translations[locale] ?? {}),
      ]),
    );
    root.render(
      <CatalogRequest.Provider value={store.request}>
        <TranslationProvider
          initialLocale={code}
          messages={withSiteCopy(messages)}
        >
          {section === "admin" ? (
            <CatalogPage
              initial={view}
              onPublication={render}
              revision={view.revision?.version ?? 0}
              localeOptions={view.locales}
            />
          ) : (
            <Page
              onPublication={render}
              revision={view.revision?.version ?? 0}
              localeOptions={view.locales}
            />
          )}
        </TranslationProvider>
      </CatalogRequest.Provider>,
    );
  }
  await render();
}
start().catch((error) => {
  console.error(error);
  root.render(
    <p role="alert">
      无法加载本地词库，请检查浏览器的 IndexedDB 权限和可用空间后刷新。
    </p>,
  );
});
