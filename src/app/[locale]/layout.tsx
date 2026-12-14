import locales from "../../../catalog/locales.json";
import SiteLayout from "../SiteLayout.tsx";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(locales).map((locale) => ({ locale }));
}

export default async function Layout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  return <SiteLayout locale={(await params).locale}>{children}</SiteLayout>;
}
