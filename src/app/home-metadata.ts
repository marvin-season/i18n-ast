import type { Metadata } from "next";
import { headers } from "next/headers";

export async function homeMetadata(english: boolean): Promise<Metadata> {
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
      canonical: english ? "/en" : "/",
      languages: { zh: "/", en: "/en" },
    },
  };
}
