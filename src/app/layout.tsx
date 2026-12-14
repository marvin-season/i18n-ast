import type { ReactNode } from "react";
import type { Metadata } from "next";
import type { LocaleOptions } from "@marvin-season/i18n-ast/admin";
import locales from "../../catalog/locales.json";
import { SiteProvider } from "../lib/site/provider.tsx";
import { loadSources } from "../lib/site/sources.ts";
import "./globals.css";

export const metadata: Metadata = {
  title: "i18n-ast · React 国际化工具",
  description:
    "用原文编写 React 组件，自动提取词条，在线编辑、预览和发布译文。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh" suppressHydrationWarning>
      <body>
        <SiteProvider
          sources={loadSources()}
          configured={locales as LocaleOptions}
        >
          {children}
        </SiteProvider>
      </body>
    </html>
  );
}
