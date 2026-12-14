import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import { transformTrans } from "@marvin-season/i18n-ast/extract";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve("src"),
      "../i18n/generated/messages.json": resolve("tests/messages.json"),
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
