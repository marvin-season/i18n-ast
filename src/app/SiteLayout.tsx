import type { ReactNode } from "react";

import { SiteProvider } from "../lib/site/provider.tsx";
import "./globals.css";

export default function SiteLayout({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  return (
    <html lang={locale}>
      <body>
        <SiteProvider locale={locale}>{children}</SiteProvider>
      </body>
    </html>
  );
}
