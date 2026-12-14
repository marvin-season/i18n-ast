import { defaultLocale, type LocaleOptions } from "../core/config.ts";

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

export type LocalePresets = Record<
  string,
  { label: string; formatLocale?: string }
>;

export function resolveLocales(presets: LocalePresets) {
  const options: LocaleOptions = {};
  for (const [code, draft] of Object.entries(presets)) {
    if (canonicalLocale(code) !== code)
      throw new Error("请使用规范的语言代码：" + code);
    const label = draft.label.trim();
    if (!label) throw new Error("请输入语种显示名称。");
    options[code] = {
      label,
      formatLocale: canonicalLocale(draft.formatLocale ?? code),
    };
  }
  if (!options[defaultLocale]) throw new Error("语种配置须包含中文原文 zh。");
  return options;
}
