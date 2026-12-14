import type { ReactNode } from "react";
import SiteLayout from "../SiteLayout.tsx";

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteLayout locale="zh">{children}</SiteLayout>;
}
