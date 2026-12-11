import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import { locales, type TranslationTable } from "./message.ts";
import { messages, urls } from "virtual:i18n-messages";

const storageKey = "i18nextLng";

export async function initializeI18n() {
  const resources = Object.fromEntries(
    await Promise.all(
      locales.map(async (locale) => {
        if (messages) return [locale, { translation: messages[locale] }];
        const response = await fetch(urls![locale]);
        if (!response.ok)
          throw new Error(`无法加载 ${locale} 词库（${response.status}）。`);
        const translation: TranslationTable = await response.json();
        return [locale, { translation }];
      }),
    ),
  );

  const stored = localStorage.getItem(storageKey);
  await i18next.use(initReactI18next).init({
    lng: stored === "en" || stored === "zh" ? stored : "zh",
    supportedLngs: [...locales],
    fallbackLng: "zh",
    keySeparator: false,
    nsSeparator: false,
    interpolation: { escapeValue: false },
    resources,
  });
  document.documentElement.lang = i18next.language;
  i18next.on("languageChanged", (language) => {
    document.documentElement.lang = language;
    localStorage.setItem(storageKey, language);
  });
}
