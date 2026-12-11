import { useTranslation as useReactTranslation } from "react-i18next";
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
    language: i18n.resolvedLanguage ?? i18n.language,
    changeLanguage: i18n.changeLanguage.bind(i18n),
    t,
  };
}
