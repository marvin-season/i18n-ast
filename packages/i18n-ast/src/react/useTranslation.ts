"use client";

import { useTranslation as useReactTranslation } from "react-i18next";
import { defaultLocale } from "../core/config.ts";
import { messageId, type MessageDescriptor } from "../core/message.ts";

type TextValue = string | number | boolean | null | undefined;

type TranslationOptions = {
  meaning?: string;
  [name: string]: TextValue;
};

export function useTranslation(): {
  language: string;
  changeLanguage: import("i18next").i18n["changeLanguage"];
  t: (
    source: string | MessageDescriptor,
    options?: TranslationOptions,
  ) => string;
} {
  const { t: translate, i18n } = useReactTranslation();

  function t(
    input: string | MessageDescriptor,
    { meaning, ...values }: TranslationOptions = {},
  ): string {
    const source = typeof input === "string" ? input : input.$msg;
    const context = typeof input === "string" ? meaning : input.meaning;
    return translate(messageId(source, context), {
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
