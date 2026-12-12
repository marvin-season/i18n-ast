import App from "../App.tsx";
import renderDemoPage from "./DemoPage.tsx";

export const metadata = { title: "国际化演示" };

export default function HomePage() {
  return renderDemoPage(App);
}
