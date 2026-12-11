"use client";

import { createInstance } from "i18next";
import { useEffect, useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import {
  localeCookieAttributes,
  localeCookieName,
  parseLocale,
} from "./locale-preference.ts";
import { locales, type Locale, type TranslationTable } from "./message.ts";

export default function TranslationProvider({
  children,
  initialLocale,
  messages,
}: {
  children: ReactNode;
  initialLocale: Locale;
  messages: Record<Locale, TranslationTable>;
}) {
  const [i18n] = useState(() => {
    const instance = createInstance();
    void instance.init({
      lng: initialLocale,
      supportedLngs: [...locales],
      fallbackLng: "zh",
      keySeparator: false,
      nsSeparator: false,
      initAsync: false,
      interpolation: { escapeValue: false },
      resources: {
        zh: { translation: messages.zh },
        en: { translation: messages.en },
      },
    });
    return instance;
  });

  useEffect(() => {
    const updateLanguage = (language: string) => {
      const locale = parseLocale(language);
      if (!locale) return;
      document.documentElement.lang = locale;
      document.cookie = `${localeCookieName}=${locale}; ${localeCookieAttributes}`;
    };
    i18n.on("languageChanged", updateLanguage);
    return () => i18n.off("languageChanged", updateLanguage);
  }, [i18n]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
