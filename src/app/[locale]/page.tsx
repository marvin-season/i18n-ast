import App from "../../App.tsx";
import renderDemoPage from "../DemoPage.tsx";
import { homeMetadata } from "../home-metadata.ts";
import { pageLocale, type LocalePageProps } from "../page-locales.ts";

export async function generateMetadata({ params }: LocalePageProps) {
  return homeMetadata(await pageLocale(params));
}
export default function HomePage(props: LocalePageProps) {
  return renderDemoPage(App, props);
}
