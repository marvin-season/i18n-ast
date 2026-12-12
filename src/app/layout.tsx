import { getPageLocales } from "./page-locales.ts";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { defaultLocale } from "@marvin-season/i18n-ast/admin";
import { localeCookieName, parseLocale } from "../i18n/locale-preference.ts";
import "../styles.css";

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const storedLocale = parseLocale(
    (await cookies()).get(localeCookieName)?.value,
    getPageLocales(),
  );

  return (
    <html lang={storedLocale ?? defaultLocale}>
      <body>{children}</body>
    </html>
  );
}
