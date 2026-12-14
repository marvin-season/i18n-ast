import type { ComponentType } from "react";
import type { LocaleOptions } from "@marvin-season/i18n-ast/admin";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import {
  getPageCatalog,
  pageLocale,
  type LocalePageProps,
} from "./page-locales.ts";
import catalog from "../i18n/generated/messages.json";
import { getTranslations, projectStore } from "@marvin-season/i18n-ast/server";
import { withSiteCopy } from "../site-copy.ts";
import CatalogPage from "../CatalogPage.tsx";

export type DemoProps = {
  revision: number;
  localeOptions: LocaleOptions;
  onPublication?: () => void;
};

export default async function renderDemoPage(
  App: ComponentType<DemoProps>,
  { params }: LocalePageProps,
) {
  const initialLocale = await pageLocale(params);
  const {
    revision,
    messages,
    locales: localeOptions,
  } = getTranslations(await getPageCatalog(), catalog);

  return (
    <TranslationProvider
      key={`${revision}:${initialLocale}:${Object.keys(localeOptions).join(",")}`}
      initialLocale={initialLocale}
      messages={withSiteCopy(messages)}
    >
      <App revision={revision} localeOptions={localeOptions} />
    </TranslationProvider>
  );
}

export async function renderCatalogPage({ params }: LocalePageProps) {
  const initialLocale = await pageLocale(params);
  const store = await projectStore();
  const {
    revision,
    messages,
    locales: localeOptions,
  } = getTranslations(await getPageCatalog(), catalog);
  return (
    <TranslationProvider
      key={`${revision}:${initialLocale}:${Object.keys(localeOptions).join(",")}`}
      initialLocale={initialLocale}
      messages={withSiteCopy(messages)}
    >
      <CatalogPage
        revision={revision}
        localeOptions={localeOptions}
        initial={await store.catalogPage()}
      />
    </TranslationProvider>
  );
}
