"use client";

import { createInstance } from "i18next";
import { useEffect, useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { locales, type Locale } from "./config.ts";
import {
  localeCookieAttributes,
  localeCookieName,
  parseLocale,
} from "./locale-preference.ts";
import type { TranslationTable } from "./message.ts";

export default function TranslationProvider({
  children,
  initialLocale,
  messages,
}: {
  children: ReactNode;
  initialLocale: Locale;
  messages: Record<string, TranslationTable | undefined>;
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
      resources: Object.fromEntries(
        locales.map((locale) => [
          locale,
          { translation: messages[locale] ?? {} },
        ]),
      ),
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
