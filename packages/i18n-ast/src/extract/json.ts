import { parseExpression } from "@babel/parser";
import type { NodePath } from "@babel/traverse";
import type { ExtractedMessage } from "../catalog/index.ts";
import { placeholders } from "../core/message.ts";
import { literal } from "./ast.ts";

export function extractJson(code: string, file: string) {
  const messages: ExtractedMessage[] = [];
  const diagnostics: string[] = [];
  if (!code.includes("$msg") && !code.includes("\\u0024"))
    return { messages, diagnostics };
  function visit(node: NodePath["node"]) {
    if (node.type === "ArrayExpression") {
      for (const item of node.elements) if (item) visit(item);
    }
    if (node.type !== "ObjectExpression") return;
    const fields = new Map<string, NodePath["node"]>();
    for (const property of node.properties) {
      if (
        property.type !== "ObjectProperty" ||
        property.key.type !== "StringLiteral"
      )
        continue;
      fields.set(property.key.value, property.value);
      visit(property.value);
    }
    if (!fields.has("$msg")) return;
    const { line, column } = node.loc!.start;
    const source = literal(fields.get("$msg"));
    const meaning = fields.has("meaning") ? literal(fields.get("meaning")) : "";
    try {
      if (!source?.trim() || meaning == null)
        throw new Error("$msg 须为非空字符串，meaning 须为字符串。");
      if (placeholders(source).has("meaning"))
        throw new Error("meaning 是保留的语义选项。");
      messages.push({
        source,
        meaning: meaning.trim(),
        references: [{ file, line, column: column + 1 }],
      });
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      diagnostics.push(`${file}:${line}:${column + 1} ${error.message}`);
    }
  }
  try {
    JSON.parse(code);
    visit(parseExpression(code));
  } catch (error) {
    diagnostics.push(`${file}: ${String(error)}`);
  }
  return { messages, diagnostics };
}
