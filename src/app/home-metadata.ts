import { getPageLocales } from "./page-locales.ts";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { messageId } from "@marvin-season/i18n-ast/core";
import { getTranslations } from "@marvin-season/i18n-ast/server";
import { defaults } from "../site-copy.ts";
import { headline, introduction } from "../admin/home-scope.ts";
import catalog from "../i18n/generated/messages.json";

export async function homeMetadata(locale: string): Promise<Metadata> {
  const locales = getPageLocales();
  const { messages } = getTranslations(catalog, locales);
  function translate(source: string) {
    const id = messageId(source);
    return messages[locale]?.[id] ?? defaults[locale]?.[id] ?? source;
  }
  const request = await headers();
  const origin =
    process.env.I18N_ORIGIN ??
    `${request.get("x-forwarded-proto") ?? "http"}://${request.get("host") ?? "localhost:3000"}`;
  return {
    metadataBase: new URL(origin),
    title: "i18n-ast · " + translate(headline),
    description: translate(introduction),
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(
        Object.keys(locales).map((code) => [code, "/" + code]),
      ),
    },
  };
}
