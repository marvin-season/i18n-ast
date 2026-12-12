import { cookies } from "next/headers";
import type { ComponentType } from "react";
import type { LocaleOptions } from "@marvin-season/i18n-ast/admin";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import { getPageLocales } from "./page-locales.ts";
import { defaultLocale } from "@marvin-season/i18n-ast/admin";
import catalog from "../i18n/generated/messages.json";
import { localeCookieName, parseLocale } from "../i18n/locale-preference.ts";
import { getTranslations } from "@marvin-season/i18n-ast/server";

export type DemoProps = { revision: number; localeOptions: LocaleOptions };

export default async function renderDemoPage(App: ComponentType<DemoProps>) {
  const localeOptions = getPageLocales();
  const initialLocale =
    parseLocale(
      (await cookies()).get(localeCookieName)?.value,
      localeOptions,
    ) ?? defaultLocale;
  const { revision, messages } = getTranslations(catalog, localeOptions);

  return (
    <TranslationProvider
      key={`${revision}:${initialLocale}:${Object.keys(localeOptions).join(",")}`}
      initialLocale={initialLocale}
      messages={messages}
    >
      <App revision={revision} localeOptions={localeOptions} />
    </TranslationProvider>
  );
}
