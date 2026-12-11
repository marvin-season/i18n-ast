import { useTranslation as useReactTranslation } from "react-i18next";
import { messageId } from "./message.ts";

type TranslationOptions = {
  meaning?: string;
  [name: string]: string | number | boolean | null | undefined;
};

export function useTranslation() {
  const { t, i18n } = useReactTranslation();
  return {
    language: i18n.resolvedLanguage ?? i18n.language,
    changeLanguage: i18n.changeLanguage.bind(i18n),
    t(source: string, { meaning, ...values }: TranslationOptions = {}) {
      return t(messageId(source, meaning), {
        defaultValue: source,
        replace: values,
        nest: false,
      });
    },
  };
}
