import { notFound } from "next/navigation";
import { cache } from "react";
import { readLocales } from "@marvin-season/i18n-ast/server";

export const getPageLocales = cache(readLocales);

export type LocalePageProps = { params: Promise<{ locale: string }> };

export async function pageLocale(params: LocalePageProps["params"]) {
  const { locale } = await params;
  if (!Object.hasOwn(getPageLocales(), locale)) notFound();
  return locale;
}
