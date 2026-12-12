import { cookies } from "next/headers";
import App from "../App.tsx";
import TranslationProvider from "../i18n/TranslationProvider.tsx";
import { getPageLocales } from "./page-locales.ts";
import { defaultLocale } from "../i18n/config.ts";
import catalog from "../i18n/generated/messages.json";
import { localeCookieName, parseLocale } from "../i18n/locale-preference.ts";
import type { TranslationTable } from "../i18n/message.ts";
import { readCatalog } from "../server/catalog-db.ts";

export const metadata = { title: "国际化演示" };

export default async function HomePage() {
  const localeOptions = getPageLocales();
  const initialLocale =
    parseLocale(
      (await cookies()).get(localeCookieName)?.value,
      localeOptions,
    ) ?? defaultLocale;
  const published = catalog.pinned
    ? undefined
    : readCatalog().catalog.revisions.at(-1);
  const revision = catalog.pinned
    ? catalog.revision
    : (published?.version ?? 0);
  const tables: Record<string, TranslationTable> = catalog.pinned
    ? catalog.messages
    : (published?.translations ?? {});
  const messages = Object.fromEntries(
    Object.keys(localeOptions).map((code) => [
      code,
      code === defaultLocale ? catalog.messages.zh : (tables[code] ?? {}),
    ]),
  );

  return (
    <TranslationProvider
      key={`${revision}:${initialLocale}:${Object.keys(localeOptions).join(",")}`}
      initialLocale={initialLocale}
      messages={messages}
    >
      <App revision={revision} localeOptions={localeOptions} />
    </TranslationProvider>
  );
}
