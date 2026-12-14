import { notFound } from "next/navigation";
import { cache } from "react";
import { projectStore } from "@marvin-season/i18n-ast/server";

export const getPageCatalog = cache(async () => (await projectStore()).read());

export type LocalePageProps = { params: Promise<{ locale: string }> };

export async function pageLocale(params: LocalePageProps["params"]) {
  const { locale } = await params;
  if (!Object.hasOwn((await getPageCatalog()).locales, locale)) notFound();
  return locale;
}
