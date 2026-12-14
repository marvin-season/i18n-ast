import traverse from "@babel/traverse";
import type { ExtractedMessage } from "../catalog/index.ts";
import { placeholders } from "../core/message.ts";
import { isMsg, isTranslationCall, literal, parseSource } from "./ast.ts";
import { isDescriptor, type Lookup } from "./descriptors.ts";
import { extractJson } from "./json.ts";
import { extractTrans, isTrans } from "./trans.ts";

export function extractFile(code: string, file: string) {
  return extractSource(code, file);
}

export function extractSource(code: string, file: string, lookup?: Lookup) {
  if (file.endsWith(".json")) return extractJson(code, file);
  const ast = parseSource(code, file);
  const messages: ExtractedMessage[] = [];
  const diagnostics: string[] = [];

  traverse(ast, {
    JSXElement(path) {
      if (!isTrans(path)) return;
      const { line, column } = path.node.loc!.start;
      try {
        messages.push({
          ...extractTrans(path),
          references: [{ file, line, column: column + 1 }],
        });
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        diagnostics.push(`${file}:${line}:${column + 1} ${error.message}`);
      }
    },
    CallExpression(path) {
      const declaration = isMsg(path);
      if (!declaration && !isTranslationCall(path)) return;
      const { line, column } = path.node.loc!.start;
      const reference = { file, line, column: column + 1 };
      try {
        const [text, options] = path.node.arguments;
        const argument = path.get("arguments")[0];
        if (!declaration && argument && isDescriptor(argument, file, lookup))
          return;
        const api = declaration ? "msg()" : "t()";
        const source = literal(text);
        if (!source?.trim())
          throw new Error(api + " 的原文必须是非空字符串字面量。");
        if (
          path.node.arguments.length > 2 ||
          (options && options.type !== "ObjectExpression")
        ) {
          throw new Error(api + " 的第二个参数须为内联对象。");
        }

        let meaning = "";
        const variables = new Set<string>();
        for (const property of options?.properties ?? []) {
          if (
            property.type !== "ObjectProperty" ||
            property.computed ||
            (property.key.type !== "Identifier" &&
              property.key.type !== "StringLiteral")
          )
            throw new Error(api + " 的选项须使用静态属性名。");
          const name =
            property.key.type === "Identifier"
              ? property.key.name
              : property.key.value;
          if (name === "__proto__")
            throw new Error("不支持 __proto__ 作为插值变量。");
          if (name === "meaning") {
            const value = literal(property.value);
            if (value == null) throw new Error("meaning 须为字符串字面量。");
            meaning = value.trim();
          } else {
            if (declaration)
              throw new Error("msg() 只接受 meaning，插值参数请传给 t()。");
            variables.add(name);
          }
        }

        const expected = placeholders(source);
        const missing = [...expected].filter((name) => !variables.has(name));
        if (!declaration && missing.length)
          throw new Error("缺少插值参数 " + missing.join("、") + "。");
        if (expected.has("meaning"))
          throw new Error("meaning 是保留的语义选项，请使用其他占位符名。");
        messages.push({ source, meaning, references: [reference] });
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        diagnostics.push(`${file}:${line}:${column + 1} ${error.message}`);
      }
    },
  });
  return { messages, diagnostics };
}
