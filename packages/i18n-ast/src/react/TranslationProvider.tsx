"use client";

import { createInstance, type InitOptions, type Resource } from "i18next";
import { useEffect, useMemo, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { defaultLocale } from "../core/config.ts";
import { pluralForms, type TranslationTable } from "../core/message.ts";

function expand(table: TranslationTable = {}, separator = "_") {
  const result: TranslationTable = {};
  for (const [id, text] of Object.entries(table)) {
    const forms = pluralForms(text);
    if (forms)
      for (const [category, form] of forms)
        result[id + separator + category] = form;
    result[id] = forms?.get("other") ?? text;
  }
  return result;
}

export default function TranslationProvider({
  children,
  initialLocale,
  fallbackLocale,
  i18next,
  onLanguageChange,
  messages,
}: {
  children: ReactNode;
  initialLocale?: string;
  i18next?: InitOptions;
  fallbackLocale?: string;
  onLanguageChange?: (locale: string) => void;
  messages: Record<string, TranslationTable | undefined>;
}) {
  const i18n = useMemo(() => {
    const ns = i18next?.defaultNS || i18next?.ns;
    const namespace = (typeof ns === "string" ? ns : ns?.[0]) || "translation";
    const resources: Resource = { ...i18next?.resources };
    for (const [code, table] of Object.entries(messages)) {
      const existing = resources[code]?.[namespace];
      resources[code] = {
        ...resources[code],
        [namespace]: {
          ...(typeof existing === "object" ? existing : {}),
          ...expand(table, i18next?.pluralSeparator),
        },
      };
    }
    const instance = createInstance();
    void instance.init({
      supportedLngs: Object.keys(resources),
      load: "currentOnly",
      returnEmptyString: false,
      keySeparator: false,
      nsSeparator: false,
      initAsync: false,
      ...i18next,
      lng: initialLocale ?? i18next?.lng ?? defaultLocale,
      fallbackLng: fallbackLocale ?? i18next?.fallbackLng ?? defaultLocale,
      interpolation: { escapeValue: false, ...i18next?.interpolation },
      resources,
    });
    return instance;
  }, [initialLocale, fallbackLocale, messages, i18next]);

  useEffect(() => {
    if (!onLanguageChange) return;
    i18n.on("languageChanged", onLanguageChange);
    return () => {
      i18n.off("languageChanged", onLanguageChange);
    };
  }, [i18n, onLanguageChange]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
