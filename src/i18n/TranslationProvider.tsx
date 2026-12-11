"use client";

import { createInstance } from "i18next";
import { useEffect, useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { locales, type Locale, type TranslationTable } from "./message.ts";

const storageKey = "i18nextLng";

export default function TranslationProvider({
  children,
  messages,
}: {
  children: ReactNode;
  messages: Record<Locale, TranslationTable>;
}) {
  const [i18n] = useState(() => {
    const instance = createInstance();
    void instance.init({
      lng: "zh",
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
    const stored = localStorage.getItem(storageKey);
    const updateLanguage = (language: string) => {
      document.documentElement.lang = language;
      localStorage.setItem(storageKey, language);
    };
    i18n.on("languageChanged", updateLanguage);
    if (stored === "en" || stored === "zh") void i18n.changeLanguage(stored);
    return () => i18n.off("languageChanged", updateLanguage);
  }, [i18n]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
