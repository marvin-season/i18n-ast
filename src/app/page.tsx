import { cookies } from "next/headers";
import App from "../App.tsx";
import TranslationProvider from "../i18n/TranslationProvider.tsx";
import catalog from "../i18n/generated/messages.json";
import { localeCookieName, parseLocale } from "../i18n/locale-preference.ts";
import type { Locale, TranslationTable } from "../i18n/message.ts";
import { readCatalog } from "../server/catalog-db.ts";

export const metadata = { title: "国际化演示" };

export default async function HomePage() {
  const initialLocale =
    parseLocale((await cookies()).get(localeCookieName)?.value) ?? "zh";
  let revision = catalog.revision;
  let messages: Record<Locale, TranslationTable> = catalog.messages;

  if (!("pinned" in catalog && catalog.pinned)) {
    const published = readCatalog().catalog.revisions.at(-1);
    revision = published?.version ?? 0;
    messages = { zh: messages.zh, en: published?.en ?? {} };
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
