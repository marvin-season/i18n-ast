import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { localeCookieName, parseLocale } from "../i18n/locale-preference.ts";
import "../styles.css";

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const storedLocale = parseLocale(
    (await cookies()).get(localeCookieName)?.value,
  );

  return (
    <html lang={storedLocale ?? "zh"}>
      <body>{children}</body>
    </html>
  );
}
