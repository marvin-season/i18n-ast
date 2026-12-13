import type { ReactNode } from "react";
import { pageLocale, type LocalePageProps } from "../page-locales.ts";
import "../../styles.css";

export default async function RootLayout({
  children,
  params,
}: LocalePageProps & { children: ReactNode }) {
  const locale = await pageLocale(params);
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
