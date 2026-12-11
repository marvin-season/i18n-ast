import { cookies } from "next/headers";
import App from "../App.tsx";
import TranslationProvider from "../i18n/TranslationProvider.tsx";
import { defaultLocale, localeOptions, locales } from "../i18n/config.ts";
import catalog from "../i18n/generated/messages.json";
import { localeCookieName, parseLocale } from "../i18n/locale-preference.ts";
import type { TranslationTable } from "../i18n/message.ts";
import { readCatalog } from "../server/catalog-db.ts";

export const metadata = { title: "国际化演示" };

export default async function HomePage() {
  const initialLocale =
    parseLocale((await cookies()).get(localeCookieName)?.value) ??
    defaultLocale;
  const pinned = "pinned" in catalog && catalog.pinned;
  let revision = catalog.revision;
  const messages: Record<string, TranslationTable | undefined> = {
    ...catalog.messages,
  };

  if (!pinned) {
    const published = readCatalog().catalog.revisions.at(-1);
    revision = published?.version ?? 0;
    messages.en = published?.en ?? {};
  }

  if (!pinned || revision > 0) {
    for (const locale of locales) {
      const bundled = localeOptions[locale].messages;
      if (bundled) messages[locale] = { ...bundled, ...messages[locale] };
    }
  }

  return (
    <TranslationProvider
      key={`${revision}:${initialLocale}`}
      initialLocale={initialLocale}
      messages={messages}
    >
      <App revision={revision} />
    </TranslationProvider>
  );
}
