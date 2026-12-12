import { readLocales } from "../../server/locales.ts";
import CatalogAdmin from "../../admin/CatalogAdmin.tsx";
import { readCatalog } from "../../server/catalog-db.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "词库管理" };

export default function AdminPage() {
  const { catalog, editVersion } = readCatalog();
  return (
    <CatalogAdmin
      initial={{
        locales: readLocales(),
        editVersion,
        messages: catalog.messages,
        revision: catalog.revisions.at(-1),
      }}
    />
  );
}
