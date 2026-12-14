"use client";

import { Trans } from "@marvin-season/i18n-ast";
import HomePage from "./home/HomePage.tsx";
import CatalogPage from "./admin/CatalogPage.tsx";
import Cart from "./examples/cart/Cart.tsx";
import Meeting from "./examples/meeting/Meeting.tsx";
import { useSite, useSitePathname } from "../lib/site/provider.tsx";

export function HomeView() {
  const site = useSite();
  return (
    <HomePage revision={site.revision} localeOptions={site.localeOptions} />
  );
}

export function AdminView() {
  const site = useSite();
  return <CatalogPage initial={site.view} localeOptions={site.localeOptions} />;
}

export function CartView() {
  const site = useSite();
  return <Cart revision={site.revision} localeOptions={site.localeOptions} />;
}

export function MeetingView() {
  const site = useSite();
  return (
    <Meeting revision={site.revision} localeOptions={site.localeOptions} />
  );
}

export function PathView() {
  const pathname = useSitePathname();
  const parts = pathname.split("/").filter(Boolean);
  const [, section, example] = parts;
  if (parts.length === 1) return <HomeView />;
  if (parts.length === 2 && section === "admin") return <AdminView />;
  if (parts.length === 3 && section === "examples" && example === "cart")
    return <CartView />;
  if (parts.length === 3 && section === "examples" && example === "meeting")
    return <MeetingView />;
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <p className="text-lg text-muted">
        <Trans>页面不存在</Trans>
      </p>
    </main>
  );
}
