import CatalogAdmin from "../../admin/CatalogAdmin.tsx";
import { catalogPage } from "../../server/catalog-query.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "词库管理" };

export default function AdminPage() {
  return <CatalogAdmin initial={catalogPage()} />;
}
