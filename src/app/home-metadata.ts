import { getPageLocales } from "./page-locales.ts";
import type { Metadata } from "next";
import { headers } from "next/headers";

export async function homeMetadata(locale: string): Promise<Metadata> {
  const english = locale === "en";
  const request = await headers();
  const origin =
    process.env.I18N_ORIGIN ??
    `${request.get("x-forwarded-proto") ?? "http"}://${request.get("host") ?? "localhost:3000"}`;
  return {
    metadataBase: new URL(origin),
    title: english ? "Internationalization demo" : "国际化演示",
    description: english
      ? "Explore translated orders, shopping carts and meeting times."
      : "查看订单、购物车和会议时间的多语言示例。",
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(
        Object.keys(getPageLocales()).map((code) => [code, "/" + code]),
      ),
    },
  };
}
