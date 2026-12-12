import { createRequire } from "node:module";
import { resolve } from "node:path";
import type { NextConfig } from "next";

const transLoader = createRequire(resolve("package.json")).resolve(
  "i18n-ast/loader",
);
const transRule = {
  condition: { not: "foreign" },
  loaders: [transLoader],
} satisfies NonNullable<NonNullable<NextConfig["turbopack"]>["rules"]>[string];

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/admin.html", destination: "/admin", permanent: true }];
  },
  turbopack: {
    rules: {
      "*.tsx": transRule,
      "*.jsx": transRule,
    },
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.[jt]sx$/,
      include: resolve("src"),
      enforce: "pre",
      use: transLoader,
    });
    return config;
  },
};

export default nextConfig;
