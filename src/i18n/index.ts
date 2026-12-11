import {
  createElement,
  Fragment,
  isValidElement,
  type ReactElement,
} from "react";
import { useTranslation as useReactTranslation } from "react-i18next";
import { messageId, placeholderPattern } from "./message.ts";

export { Trans, TransValue, transValue } from "./Trans.tsx";

type TextValue = string | number | boolean | null | undefined;

type TranslationOptions<Value = TextValue> = {
  meaning?: string;
  [name: string]: Value | string | undefined;
};

export function useTranslation() {
  const { t: translate, i18n } = useReactTranslation();

  function t(source: string, options?: TranslationOptions): string;
  function t(
    source: string,
    options: TranslationOptions<TextValue | ReactElement>,
  ): string | (string | ReactElement)[];
  function t(
    source: string,
    { meaning, ...values }: TranslationOptions<TextValue | ReactElement> = {},
  ) {
    const rich = Object.values(values).some(isValidElement);
    const message = translate(messageId(source, meaning), {
      defaultValue: source,
      replace: values,
      nest: false,
      skipInterpolation: rich,
    });
    if (!rich) return message;

    return message.split(placeholderPattern).map((part, index) => {
      if (index % 2 === 0) return part;
      const value = Object.hasOwn(values, part) ? values[part] : undefined;
      return isValidElement(value)
        ? createElement(Fragment, { key: index }, value)
        : String(value ?? "");
    });
  }

  return {
    language: i18n.resolvedLanguage ?? i18n.language,
    changeLanguage: i18n.changeLanguage.bind(i18n),
    t,
  };
}
