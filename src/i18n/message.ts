import { parseRichMessage } from "./rich-message.ts";

export const locales = ["zh", "en"] as const;
export type Locale = (typeof locales)[number];
export type TranslationTable = Record<string, string>;
export const placeholderPattern = /\{\{\s*([a-zA-Z_]\w*)\s*\}\}/g;

export function messageId(source: string, meaning = "") {
  return "m_" + encodeURIComponent(JSON.stringify([source, meaning.trim()]));
}

export function placeholders(text: string) {
  const names = new Set<string>();
  const remainder = text.replace(placeholderPattern, (_, name: string) => {
    names.add(name);
    return "";
  });
  if (remainder.includes("{{") || remainder.includes("}}")) {
    throw new Error("请使用 {{name}} 格式的具名占位符。");
  }
  return names;
}

export function validateTranslation(source: string, translation: string) {
  const expected = placeholders(source);
  const sourceTags = /<\d+(?:\/|>)/.test(source)
    ? parseRichMessage(source).tags
    : undefined;
  if (!translation) return;
  const actual = placeholders(translation);
  const missing = [...expected].filter((name) => !actual.has(name));
  const extra = [...actual].filter((name) => !expected.has(name));
  const errors = [
    missing.length && "缺少占位符 " + missing.join("、"),
    extra.length && "多余占位符 " + extra.join("、"),
  ].filter(Boolean);
  if (errors.length) throw new Error(errors.join("，"));
  if (sourceTags?.size) {
    const { tags } = parseRichMessage(translation);
    if (
      tags.size !== sourceTags.size ||
      [...sourceTags].some(([index, kind]) => tags.get(index) !== kind)
    ) {
      throw new Error("译文须保留原文中的编号标签。");
    }
  }
}
