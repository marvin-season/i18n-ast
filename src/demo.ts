import type { LocaleOptions } from "@marvin-season/i18n-ast/admin";

export type DemoProps = {
  revision: number;
  localeOptions: LocaleOptions;
  onPublication?: () => void;
};
