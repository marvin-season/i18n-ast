import { parseRichMessage } from "./rich-message.ts";

export type TranslationTable = Record<string, string>;
export type MessageDescriptor = Readonly<{ $msg: string; meaning?: string }>;

export function msg(
  source: string,
  { meaning }: { meaning?: string } = {},
): MessageDescriptor {
  return meaning?.trim()
    ? { $msg: source, meaning: meaning.trim() }
    : { $msg: source };
}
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

export function pluralForms(text: string) {
  if (!/^@plural(?:\r?\n|$)/.test(text)) return;
  const forms = new Map<string, string>();
  for (const line of text.trimEnd().split(/\r?\n/).slice(1)) {
    const match = /^(zero|one|two|few|many|other)\s+(.+)$/.exec(line);
    if (!match || forms.has(match[1]) || !match[2].trim())
      throw new Error("复数分支格式错误或重复。");
    forms.set(match[1], match[2]);
  }
  if (!forms.has("other")) throw new Error("复数译文须包含 other 分支。");
  return forms;
}

export function validateTranslation(source: string, translation: string) {
  const forms = pluralForms(translation);
  if (!forms) return validateSentence(source, translation);
  if (!placeholders(source).has("count"))
    throw new Error("复数原文须包含 {{count}}。");
  for (const text of forms.values()) validateSentence(source, text);
  return parseRichMessage(source).parts;
}

function validateSentence(source: string, translation: string) {
  const expected = placeholders(source);
  const parsedSource = parseRichMessage(source);
  if (!translation || translation === source) return parsedSource.parts;
  const actual = placeholders(translation);
  const missing = [...expected].filter((name) => !actual.has(name));
  const extra = [...actual].filter((name) => !expected.has(name));
  const errors = [
    missing.length && "缺少占位符 " + missing.join("、"),
    extra.length && "多余占位符 " + extra.join("、"),
  ].filter(Boolean);
  if (errors.length) throw new Error(errors.join("，"));
  const { parts, tags } = parseRichMessage(translation);
  if (
    tags.size !== parsedSource.tags.size ||
    [...parsedSource.tags].some(([index, kind]) => tags.get(index) !== kind)
  ) {
    throw new Error("译文须保留原文中的编号标签。");
  }
  return parts;
}
