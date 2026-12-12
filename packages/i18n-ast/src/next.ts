import { createRequire } from "node:module";
import type { NextConfig } from "next";

const loader = createRequire(import.meta.url).resolve("../loader.cjs");

export function withI18n(config: NextConfig = {}): NextConfig {
  const rules = { ...config.turbopack?.rules };
  for (const glob of ["*.tsx", "*.jsx"]) {
    const previous = rules[glob];
    const rule = { condition: { not: "foreign" as const }, loaders: [loader] };
    rules[glob] = previous
      ? [rule, ...(Array.isArray(previous) ? previous : [previous])]
      : rule;
  }
  return {
    ...config,
    turbopack: { ...config.turbopack, rules },
    webpack(webpackConfig, options) {
      webpackConfig.module.rules.push({
        test: /\.[jt]sx$/,
        exclude: /node_modules/,
        enforce: "pre",
        use: loader,
      });
      return config.webpack
        ? config.webpack(webpackConfig, options)
        : webpackConfig;
    },
  };
}
