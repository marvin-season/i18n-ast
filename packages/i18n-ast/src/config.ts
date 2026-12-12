export type LocaleOptions = Record<
  string,
  { label: string; formatLocale: string }
>;
export type LocaleDraft = LocaleOptions[string] & { code: string };
export const defaultLocale = "zh";
