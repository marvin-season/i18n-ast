import type { LocaleOptions } from "@marvin-season/i18n-ast/admin";

export const localeCookieName = "i18nextLng";
export const localeCookieAttributes = "Path=/; Max-Age=31536000; SameSite=Lax";

export function parseLocale(value: string | undefined, locales: LocaleOptions) {
  return value && Object.hasOwn(locales, value) ? value : undefined;
}
