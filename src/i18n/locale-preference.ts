import { locales } from "./message.ts";

export const localeCookieName = "i18nextLng";
export const localeCookieAttributes = "Path=/; Max-Age=31536000; SameSite=Lax";

export function parseLocale(value: string | undefined) {
  return locales.find((locale) => locale === value);
}
