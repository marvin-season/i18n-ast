"use client";

import { createInstance } from "i18next";
import { useEffect, useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { defaultLocale } from "./config.ts";
import {
  localeCookieAttributes,
  localeCookieName,
} from "./locale-preference.ts";
import type { TranslationTable } from "./message.ts";

export default function TranslationProvider({
  children,
  initialLocale,
  messages,
}: {
  children: ReactNode;
  initialLocale: string;
  messages: Record<string, TranslationTable | undefined>;
}) {
  const [i18n] = useState(() => {
    const locales = Object.keys(messages);
    const instance = createInstance();
    void instance.init({
      lng: initialLocale,
      supportedLngs: locales,
      load: "currentOnly",
      fallbackLng: defaultLocale,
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
    const updateLanguage = (locale: string) => {
      if (!Object.hasOwn(messages, locale)) return;
      document.documentElement.lang = locale;
      document.cookie = `${localeCookieName}=${locale}; ${localeCookieAttributes}`;
    };
    i18n.on("languageChanged", updateLanguage);
    return () => i18n.off("languageChanged", updateLanguage);
  }, [i18n, messages]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
