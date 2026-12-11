import type { TranslationTable } from "./message.ts";
import { japaneseMessages } from "./messages/ja.ts";

const configuredLocales = {
  zh: { label: "简体中文", formatLocale: "zh-CN" },
  en: { label: "English", formatLocale: "en-US" },
  ja: { label: "日本語", formatLocale: "ja-JP", messages: japaneseMessages },
};

export type Locale = keyof typeof configuredLocales;
export const localeOptions: Record<
  Locale,
  { label: string; formatLocale: string; messages?: TranslationTable }
> = configuredLocales;
export const locales = Object.keys(localeOptions) as Locale[];
export const defaultLocale: Locale = "zh";
