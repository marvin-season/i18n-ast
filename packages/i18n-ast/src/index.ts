"use client";

import { useTranslation as useReactTranslation } from "react-i18next";
const defaultLocale = "zh";
import { messageId } from "./message.ts";

export { Trans, TransValue } from "./Trans.tsx";
export { default as TranslationProvider } from "./TranslationProvider.tsx";
export {
  messageId,
  validateTranslation,
  type TranslationTable,
} from "./message.ts";

type TextValue = string | number | boolean | null | undefined;

type TranslationOptions = {
  meaning?: string;
  [name: string]: TextValue;
};

export function useTranslation(): {
  language: string;
  changeLanguage: import("i18next").i18n["changeLanguage"];
  t: (source: string, options?: TranslationOptions) => string;
} {
  const { t: translate, i18n } = useReactTranslation();

  function t(
    source: string,
    { meaning, ...values }: TranslationOptions = {},
  ): string {
    return translate(messageId(source, meaning), {
      defaultValue: source,
      replace: values,
      count: typeof values.count === "number" ? values.count : undefined,
      nest: false,
    });
  }

  return {
    language: i18n.language ?? defaultLocale,
    changeLanguage: i18n.changeLanguage.bind(i18n),
    t,
  };
}
