import { cookies } from "next/headers";
import type { ReactNode } from "react";
import {
  localeCookieAttributes,
  localeCookieName,
  parseLocale,
} from "../i18n/locale-preference.ts";
import "../styles.css";

const migrationStyleId = "locale-migration-style";

const migrateLocale = `
  try {
    const key = "${localeCookieName}";
    const saved = localStorage.getItem(key);
    if (saved === "zh" || saved === "en") {
      const preference = key + "=" + saved;
      document.cookie = preference + "; ${localeCookieAttributes}";
      if (document.cookie.split("; ").includes(preference)) {
        localStorage.removeItem(key);
        if (saved === "en" && location.pathname === "/") {
          try {
            document.getElementById("${migrationStyleId}")?.sheet?.insertRule("html { visibility: hidden; }");
          } finally {
            location.reload();
          }
        }
      }
    }
  } catch {}
`;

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
      <head>
        {!storedLocale && (
          <>
            {/* Keep the initial HTML attributes intact while hiding the legacy page before reload. */}
            <style id={migrationStyleId} />
            <script dangerouslySetInnerHTML={{ __html: migrateLocale }} />
          </>
        )}
      </head>
      <body>{children}</body>
    </html>
  );
}
