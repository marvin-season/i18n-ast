import type { ReactNode } from "react";
import locales from "../../../catalog/locales.json";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(locales).map((locale) => ({ locale }));
}

export default function LocaleLayout({ children }: { children: ReactNode }) {
  return children;
}
