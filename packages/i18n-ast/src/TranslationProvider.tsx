"use client";

import { createInstance } from "i18next";
import { useEffect, useMemo, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
const defaultLocale = "zh";
import { pluralForms, type TranslationTable } from "./message.ts";

function expand(table: TranslationTable = {}) {
  const result: TranslationTable = {};
  for (const [id, text] of Object.entries(table)) {
    const forms = pluralForms(text);
    if (forms)
      for (const [category, form] of forms) result[id + "_" + category] = form;
    result[id] = forms?.get("other") ?? text;
  }
  return result;
}

export default function TranslationProvider({
  children,
  initialLocale,
  fallbackLocale = defaultLocale,
  onLanguageChange,
  messages,
}: {
  children: ReactNode;
  initialLocale: string;
  fallbackLocale?: string;
  onLanguageChange?: (locale: string) => void;
  messages: Record<string, TranslationTable | undefined>;
}) {
  const i18n = useMemo(() => {
    const locales = Object.keys(messages);
    const instance = createInstance();
    void instance.init({
      lng: initialLocale,
      supportedLngs: locales,
      load: "currentOnly",
      fallbackLng: fallbackLocale,
      returnEmptyString: false,
      keySeparator: false,
      nsSeparator: false,
      initAsync: false,
      interpolation: { escapeValue: false },
      resources: Object.fromEntries(
        locales.map((locale) => [
          locale,
          { translation: expand(messages[locale]) },
        ]),
      ),
    });
    return instance;
  }, [initialLocale, fallbackLocale, messages]);

  useEffect(() => {
    if (!onLanguageChange) return;
    i18n.on("languageChanged", onLanguageChange);
    return () => {
      i18n.off("languageChanged", onLanguageChange);
    };
  }, [i18n, onLanguageChange]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
