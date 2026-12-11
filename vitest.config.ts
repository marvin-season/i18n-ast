import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import { transformTrans } from "./tooling/extract.ts";

export default defineConfig({
  resolve: { alias: { "@": resolve("src") } },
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
