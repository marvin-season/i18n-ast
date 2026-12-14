import type { NextConfig } from "next";
import { withI18n } from "@marvin-season/i18n-ast/next";

const basePath = (process.env.PAGES_BASE_PATH || "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(basePath ? { basePath } : {}),
};

export default withI18n(nextConfig);
