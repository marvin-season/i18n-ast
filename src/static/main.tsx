import { createRoot } from "react-dom/client";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import type { ExtractedMessage } from "@marvin-season/i18n-ast/catalog";
import locales from "../../catalog/locales.json";
import App from "../App.tsx";
import Cart from "../app/examples/cart/Cart.tsx";
import Meeting from "../app/examples/meeting/Meeting.tsx";
import CatalogAdmin from "../admin/CatalogAdmin.tsx";
import { CatalogRequest } from "../admin/request.ts";
import { openCatalog } from "./catalog.ts";
import { queryPage } from "./query.ts";
import "../styles.css";
import Landing from "./Landing.tsx";

declare const __SOURCES__: [string, ExtractedMessage][];
const root = createRoot(document.getElementById("root")!);

async function start() {
  const path = new URLSearchParams(location.search).get("page");
  if (!path || path === "/") {
    root.render(<Landing />);
    return;
  }
  const sources = new Map(__SOURCES__);
  const store = await openCatalog(
    "i18n-ast:" + new URL(".", location.href).pathname,
    sources,
    locales,
  );
  const view = await store.read();
  if (path === "/admin") {
    document.title = "词库管理";
    root.render(
      <CatalogRequest.Provider value={store.request}>
        <CatalogAdmin initial={queryPage(view)} />
      </CatalogRequest.Provider>,
    );
    return;
  }
  const [, code, , example] = path.split("/");
  if (!Object.hasOwn(view.locales, code)) {
    location.replace("?page=/zh");
    return;
  }
  document.documentElement.lang = code;
  document.title = "国际化演示";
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
    <TranslationProvider initialLocale={code} messages={messages}>
      <Page
        revision={view.revision?.version ?? 0}
        localeOptions={view.locales}
      />
    </TranslationProvider>,
  );
}
start().catch((error) => {
  console.error(error);
  root.render(
    <p role="alert">
      无法加载本地词库，请检查浏览器的 IndexedDB 权限和可用空间后刷新。
    </p>,
  );
});
