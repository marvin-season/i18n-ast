import { resolve } from "node:path";
import { defineConfig } from "vite";
import { scanSources, transformTrans } from "@marvin-season/i18n-ast/extract";

const { messages, diagnostics } = scanSources(process.cwd());
if (diagnostics.length) throw new Error(diagnostics.join("\n"));

export default defineConfig({
  base: "./",
  build: { outDir: "out" },
  define: { __SOURCES__: JSON.stringify([...messages]) },
  resolve: {
    alias: [
      {
        find: /^\.\.?\/navigation\.ts$/,
        replacement: resolve("src/static/navigation.tsx"),
      },
    ],
  },
  plugins: [
    {
      name: "i18n-trans",
      enforce: "pre",
      transform(code, id) {
        if (id.startsWith(resolve("src")) && /\.[jt]sx$/.test(id))
          return transformTrans(code, id);
      },
    },
  ],
});
