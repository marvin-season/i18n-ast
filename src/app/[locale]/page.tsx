import { catalogPage } from "@marvin-season/i18n-ast/server";
import { homeCatalogParams } from "../../admin/home-scope.ts";
import App from "../../App.tsx";
import renderDemoPage from "../DemoPage.tsx";
import { homeMetadata } from "../home-metadata.ts";
import { pageLocale, type LocalePageProps } from "../page-locales.ts";

export async function generateMetadata({ params }: LocalePageProps) {
  return homeMetadata(await pageLocale(params));
}
export default function HomePage(props: LocalePageProps) {
  return renderDemoPage(App, props, (locale) =>
    catalogPage(homeCatalogParams(locale)),
  );
}
