import { getPageCatalog } from "./page-locales.ts";
import { defaults } from "../site-copy.ts";
import { messageId } from "@marvin-season/i18n-ast/core";
import type { Metadata } from "next";
import { headers } from "next/headers";

export async function homeMetadata(locale: string): Promise<Metadata> {
  const text = (source: string) =>
    defaults[locale]?.[messageId(source)] ?? source;
  const request = await headers();
  const origin =
    process.env.I18N_ORIGIN ??
    `${request.get("x-forwarded-proto") ?? "http"}://${request.get("host") ?? "localhost:3000"}`;
  return {
    metadataBase: new URL(origin),
    title: "i18n-ast · " + text("React 国际化，从原文开始"),
    description: text(
      "用熟悉的 JSX 写组件，自动提取词条，在页面上完成翻译和发布。",
    ),
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(
        Object.keys((await getPageCatalog()).locales).map((code) => [
          code,
          "/" + code,
        ]),
      ),
    },
  };
}
