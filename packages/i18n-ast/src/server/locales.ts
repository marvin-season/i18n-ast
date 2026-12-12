import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  linkSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import {
  defaultLocale,
  type LocaleDraft,
  type LocaleOptions,
} from "../config.ts";

export function configPath() {
  const explicit = process.env.I18N_LOCALES;
  const directory = process.env.I18N_DATA_DIR;
  const seed = resolve("catalog/locales.json");
  if (explicit) return resolve(/* turbopackIgnore: true */ explicit);
  if (!directory && existsSync(seed)) return seed;
  const file = resolve(
    /* turbopackIgnore: true */ directory || "data",
    "locales.json",
  );
  if (!existsSync(file)) {
    mkdirSync(directory || "data", { recursive: true });
    const tmp = file + "." + randomUUID() + ".tmp";
    try {
      writeFileSync(
        tmp,
        existsSync(seed)
          ? readFileSync(seed)
          : JSON.stringify(
              { zh: { label: "中文" }, en: { label: "English" } },
              null,
              2,
            ),
        { flag: "wx" },
      );
      linkSync(tmp, file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    } finally {
      rmSync(tmp, { force: true });
    }
  }
  return file;
}

function canonicalLocale(value: string) {
  try {
    const [code] = Intl.getCanonicalLocales(value.trim());
    if (
      code &&
      Intl.DateTimeFormat.supportedLocalesOf(code).length &&
      Intl.NumberFormat.supportedLocalesOf(code).length
    )
      return code;
  } catch {
    // Invalid language tag.
  }
  throw new Error("无效或不支持的语言代码：" + value);
}

const optionsSchema = z.record(
  z.string(),
  z.strictObject({
    label: z.string().trim().min(1),
    formatLocale: z.string().optional(),
  }),
);

export function readLocales(): LocaleOptions {
  const entries = optionsSchema.parse(
    JSON.parse(readFileSync(configPath(), "utf8")),
  );
  const options: LocaleOptions = {};
  for (const [key, { label, formatLocale }] of Object.entries(entries)) {
    const code = canonicalLocale(key);
    if (Object.hasOwn(options, code)) throw new Error("语种重复：" + code);
    options[code] = {
      label,
      formatLocale: canonicalLocale(formatLocale ?? code),
    };
  }
  if (!options[defaultLocale]) throw new Error("语种配置须包含中文原文 zh。");
  return options;
}

export function addLocale(draft: LocaleDraft) {
  const options = readLocales();
  const code = canonicalLocale(draft.code);
  if (Object.hasOwn(options, code)) throw new Error("语种已存在：" + code);
  const label = draft.label.trim();
  if (!label) throw new Error("请输入语种显示名称。");
  options[code] = {
    label,
    formatLocale: canonicalLocale(draft.formatLocale || code),
  };
  const path = configPath();
  const temporary = path + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(temporary, JSON.stringify(options, null, 2) + "\n", {
      flag: "wx",
    });
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
  return options;
}
