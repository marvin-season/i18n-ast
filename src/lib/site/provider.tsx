"use client";

import type { ReactNode } from "react";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import { messagesFromCatalog } from "@marvin-season/i18n-ast/resources";
import catalog from "../../../catalog.json";
import locales from "../../../catalog/locales.json";

export const messages = messagesFromCatalog(catalog, locales);

export function SiteProvider({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  return (
    <TranslationProvider initialLocale={locale} messages={messages}>
      {children}
    </TranslationProvider>
  );
}
