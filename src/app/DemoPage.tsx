import type { ComponentType } from "react";
import type { CatalogView, LocaleOptions } from "@marvin-season/i18n-ast/admin";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import {
  getPageLocales,
  pageLocale,
  type LocalePageProps,
} from "./page-locales.ts";
import catalog from "../i18n/generated/messages.json";
import { getTranslations } from "@marvin-season/i18n-ast/server";
import { withSiteCopy } from "../site-copy.ts";

export type DemoProps = {
  revision: number;
  localeOptions: LocaleOptions;
  onPublication?: () => void;
  initialCatalog?: CatalogView;
};

export default async function renderDemoPage(
  App: ComponentType<DemoProps>,
  { params }: LocalePageProps,
  loadCatalog?: (locale: string) => CatalogView,
) {
  const localeOptions = getPageLocales();
  const initialLocale = await pageLocale(params);
  const { revision, messages } = getTranslations(catalog, localeOptions);

  return (
    <TranslationProvider
      key={initialLocale}
      initialLocale={initialLocale}
      messages={withSiteCopy(messages)}
    >
      <App
        revision={revision}
        localeOptions={localeOptions}
        initialCatalog={loadCatalog?.(initialLocale)}
      />
    </TranslationProvider>
  );
}
