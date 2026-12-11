import { useTranslation as useReactTranslation } from "react-i18next";
import { defaultLocale } from "./config.ts";
import { parseLocale } from "./locale-preference.ts";
import { messageId } from "./message.ts";

export { Trans, TransValue } from "./Trans.tsx";

type TextValue = string | number | boolean | null | undefined;

type TranslationOptions = {
  meaning?: string;
  [name: string]: TextValue;
};

export function useTranslation() {
  const { t: translate, i18n } = useReactTranslation();

  function t(
    source: string,
    { meaning, ...values }: TranslationOptions = {},
  ): string {
    return translate(messageId(source, meaning), {
      defaultValue: source,
      replace: values,
      nest: false,
    });
  }

  return {
    language: parseLocale(i18n.language) ?? defaultLocale,
    changeLanguage: i18n.changeLanguage.bind(i18n),
    t,
  };
}
