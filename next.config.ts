import type { NextConfig } from "next";
import { withI18n } from "@marvin-season/i18n-ast/next";

const basePath = (process.env.PAGES_BASE_PATH || "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // Only next dev discovers the local catalog handler (route.mts).
  ...(process.env.NODE_ENV === "development"
    ? { pageExtensions: ["tsx", "ts", "jsx", "js", "mts"] }
    : { output: "export" }),
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(basePath ? { basePath } : {}),
};

export default withI18n(nextConfig);
