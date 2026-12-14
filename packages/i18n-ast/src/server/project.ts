import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { CatalogAdapter } from "../admin/adapter.ts";
import { z } from "zod";
import type { InitOptions } from "i18next";

const locale = z.string().refine((code) => {
  try {
    return (
      Intl.getCanonicalLocales(code)[0] === code &&
      Intl.DateTimeFormat.supportedLocalesOf(code).length > 0
    );
  } catch {
    return false;
  }
}, "请使用规范的语言代码");

const schema = z.object({
  sourceLocale: z.literal("zh"),
  defaultLocale: locale.optional(),
  i18next: z
    .custom<InitOptions>(
      (value) =>
        value !== null && typeof value === "object" && !Array.isArray(value),
    )
    .optional(),
  locales: z.record(
    locale,
    z.object({
      label: z.string().trim().min(1),
      formatLocale: locale.optional(),
    }),
  ),
  src: z.string().min(1).optional(),
  out: z.string().min(1).optional(),
  adapter: z
    .custom<CatalogAdapter>((value) => {
      const adapter = value as Partial<CatalogAdapter> | undefined;
      return (
        typeof adapter?.read === "function" &&
        typeof adapter.compareAndSet === "function"
      );
    }, "adapter 需要实现 read 和 compareAndSet。")
    .optional(),
  revision: z.number().int().nonnegative().optional(),
});

export type I18nConfig = z.input<typeof schema>;

export function configure(input: I18nConfig) {
  const config = schema.parse(input);
  const language =
    config.i18next?.lng ?? config.defaultLocale ?? config.sourceLocale;
  for (const code of [config.sourceLocale, language]) {
    if (!Object.hasOwn(config.locales, code))
      throw new Error("i18n.config.ts 的 locales 缺少语种：" + code);
  }
  return config;
}

export async function loadProject() {
  const file = resolve(
    /* turbopackIgnore: true */ process.env.I18N_CONFIG ?? "i18n.config.ts",
  );
  if (!process.env.I18N_CONFIG && !existsSync(file)) return;
  // Load the host's config from disk even when the SDK is bundled by Next.js.
  const load = process.getBuiltinModule("node:module").createRequire(file);
  return configure(load(file).default);
}
