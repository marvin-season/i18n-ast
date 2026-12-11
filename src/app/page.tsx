import { connection } from "next/server";
import App from "../App.tsx";
import TranslationProvider from "../i18n/TranslationProvider.tsx";
import catalog from "../i18n/generated/messages.json";
import type { Locale, TranslationTable } from "../i18n/message.ts";
import { readCatalog } from "../server/catalog-db.ts";

export const metadata = { title: "国际化演示" };

export default async function HomePage() {
  let revision = catalog.revision;
  let messages: Record<Locale, TranslationTable> = catalog.messages;

  if (!("pinned" in catalog && catalog.pinned)) {
    await connection();
    const published = readCatalog().catalog.revisions.at(-1);
    revision = published?.version ?? 0;
    messages = { zh: messages.zh, en: published?.en ?? {} };
  }

  return (
    <TranslationProvider key={revision} messages={messages}>
      <App revision={revision} />
    </TranslationProvider>
  );
}
