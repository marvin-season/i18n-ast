import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import { transformTrans } from "@marvin-season/i18n-ast/extract";

export default defineConfig({
  test: { setupFiles: ["tests/setup.ts"] },
  resolve: {
    alias: {
      "@": resolve("src"),
    },
  },
  plugins: [
    {
      name: "i18n-trans",
      enforce: "pre",
      transform(code, id) {
        if (/\.[jt]sx$/.test(id)) return transformTrans(code, id);
      },
    },
  ],
});
