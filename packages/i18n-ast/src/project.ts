import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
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
  sqlite: z.boolean().optional(),
  dataDir: z.string().min(1).optional(),
  revision: z.number().int().nonnegative().optional(),
});

export type I18nConfig = z.input<typeof schema>;

function save(path: string, value: unknown) {
  const tmp = path + "." + randomUUID() + ".tmp";
  writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
  renameSync(tmp, path);
}

export function configure(input: I18nConfig) {
  const config = schema.parse(input);
  const language =
    config.i18next?.lng ?? config.defaultLocale ?? config.sourceLocale;
  for (const code of [config.sourceLocale, language]) {
    if (!Object.hasOwn(config.locales, code))
      throw new Error("i18n.config.ts 的 locales 缺少语种：" + code);
  }
  if (config.revision !== undefined)
    process.env.I18N_REVISION ??= String(config.revision);
  if (!config.sqlite) return config;
  process.env.I18N_DATA_DIR ??= config.dataDir ?? "data";
  const file = resolve(
    process.env.I18N_LOCALES ||
      resolve(process.env.I18N_DATA_DIR, "locales.json"),
  );
  const managed = file + ".managed";
  const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
  const current = existsSync(file) ? read(file) : {};
  const previous = existsSync(managed)
    ? z.array(z.string()).parse(read(managed))
    : [];
  // Only remove presets formerly owned by this config. Keep admin additions.
  const extra = { ...current };
  const codes = Object.keys(config.locales);
  for (const code of [...previous, ...codes]) delete extra[code];
  const next = { ...config.locales, ...extra };
  mkdirSync(dirname(file), { recursive: true });
  if (JSON.stringify(current) !== JSON.stringify(next)) save(file, next);
  if (JSON.stringify(previous) !== JSON.stringify(codes)) save(managed, codes);
  return config;
}
