import type { LocalePageProps } from "../../../page-locales.ts";
import renderDemoPage from "../../../DemoPage.tsx";
import Cart from "../../../examples/cart/Cart.tsx";

export default function CartPage(props: LocalePageProps) {
  return renderDemoPage(Cart, props);
}
