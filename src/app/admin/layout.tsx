import type { ReactNode } from "react";
import "../../styles.css";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh">
      <body>{children}</body>
    </html>
  );
}
