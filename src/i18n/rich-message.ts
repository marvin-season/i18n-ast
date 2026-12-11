const tagPattern = /<(\/?)(0|[1-9]\d*)(\/?)>/g;

type RichPart = string | { index: number; children?: RichPart[] };

export function parseRichMessage(text: string) {
  const parts: RichPart[] = [];
  const tags = new Map<number, "paired" | "self-closing">();
  const stack: { index: number; parts: RichPart[] }[] = [{ index: -1, parts }];
  let position = 0;

  for (const match of text.matchAll(tagPattern)) {
    const [tag, close, number, selfClosing] = match;
    const index = Number(number);
    const current = stack.at(-1)!;
    if (position < match.index) {
      current.parts.push(text.slice(position, match.index));
    }
    position = match.index + tag.length;
    if (close) {
      if (selfClosing || current.index !== index) {
        throw new Error("标签闭合位置无效 " + tag);
      }
      stack.pop();
      continue;
    }
    if (tags.has(index)) throw new Error("标签重复 " + tag);
    tags.set(index, selfClosing ? "self-closing" : "paired");
    if (selfClosing) {
      current.parts.push({ index });
    } else {
      const children: RichPart[] = [];
      current.parts.push({ index, children });
      stack.push({ index, parts: children });
    }
  }
  if (stack.length > 1)
    throw new Error("标签未闭合 <" + stack.at(-1)!.index + ">");
  const rest = text.slice(position);
  if (rest) parts.push(rest);
  return { parts, tags };
}

export type { RichPart };
