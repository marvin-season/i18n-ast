import App from "../App.tsx";
import renderDemoPage from "./DemoPage.tsx";

import { homeMetadata } from "./home-metadata.ts";
export function generateMetadata() {
  return homeMetadata(false);
}

export default function HomePage() {
  return renderDemoPage(App);
}
