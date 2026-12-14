import { renderCatalogPage } from "../../DemoPage.tsx";
import type { LocalePageProps } from "../../page-locales.ts";

export const dynamic = "force-dynamic";

export default function AdminLocalePage(props: LocalePageProps) {
  return renderCatalogPage(props);
}
