import { readFileSync, readdirSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { parse } from "@babel/parser";
import traverse from "@babel/traverse";
import type { NodePath } from "@babel/traverse";
import { messageId, placeholders } from "../src/i18n/message.ts";
import type { ExtractedMessage } from "../src/i18n/catalog.ts";

function isTranslationCall(path: NodePath) {
  if (!path.isCallExpression()) return false;
  const callee = path.get("callee");
  if (!callee.isIdentifier()) return false;
  const binding = path.scope.getBinding(callee.node.name);
  if (!binding?.constant || !binding.path.isVariableDeclarator()) return false;

  const pattern = binding.path.get("id");
  const initializer = binding.path.get("init");
  if (!pattern.isObjectPattern() || !initializer.isCallExpression())
    return false;
  const hook = initializer.get("callee");
  if (!hook.isIdentifier()) return false;
  const hookBinding = hook.scope.getBinding(hook.node.name)?.path;
  if (
    !hookBinding?.isImportSpecifier() ||
    !hookBinding.parentPath.isImportDeclaration()
  )
    return false;
  const imported = hookBinding.node.imported;
  const importName =
    imported.type === "Identifier" ? imported.name : imported.value;
  if (
    importName !== "useTranslation" ||
    hookBinding.parentPath.node.source.value !== "@/i18n"
  )
    return false;

  return pattern.node.properties.some(
    (property) =>
      property.type === "ObjectProperty" &&
      !property.computed &&
      ((property.key.type === "Identifier" && property.key.name === "t") ||
        (property.key.type === "StringLiteral" &&
          property.key.value === "t")) &&
      ((property.value.type === "Identifier" &&
        property.value.name === callee.node.name) ||
        (property.value.type === "AssignmentPattern" &&
          property.value.left.type === "Identifier" &&
          property.value.left.name === callee.node.name)),
  );
}

function literal(node: NodePath["node"] | null | undefined) {
  if (node?.type === "StringLiteral") return node.value;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0].value.cooked;
  }
}

export function extractFile(code: string, file: string) {
  const ast = parse(code, {
    sourceType: "unambiguous",
    plugins: extname(file).endsWith("x")
      ? ["typescript", "jsx"]
      : ["typescript"],
  });
  const messages: ExtractedMessage[] = [];
  const diagnostics: string[] = [];

  traverse(ast, {
    CallExpression(path) {
      if (!isTranslationCall(path)) return;
      const { line, column } = path.node.loc!.start;
      const reference = { file, line, column: column + 1 };
      try {
        const [text, options] = path.node.arguments;
        const source = literal(text);
        if (!source?.trim())
          throw new Error("t() 的原文必须是非空字符串字面量。");
        if (
          path.node.arguments.length > 2 ||
          (options && options.type !== "ObjectExpression")
        ) {
          throw new Error("t() 的第二个参数须为内联对象。");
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
            throw new Error("t() 的选项须使用静态属性名。");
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
            variables.add(name);
          }
        }

        const expected = placeholders(source);
        const missing = [...expected].filter((name) => !variables.has(name));
        if (missing.length)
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

export function scanSources(root: string) {
  const messages = new Map<string, ExtractedMessage>();
  const diagnostics: string[] = [];

  function visit(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort(
      (a, b) => a.name.localeCompare(b.name, "en"),
    )) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (
        entry.isFile() &&
        /\.[jt]sx?$/.test(entry.name) &&
        !/\.(?:d\.ts|(?:test|spec)\.[jt]sx?)$/.test(entry.name)
      ) {
        const file = relative(root, path).replaceAll("\\", "/");
        const extracted = extractFile(readFileSync(path, "utf8"), file);
        diagnostics.push(...extracted.diagnostics);
        for (const message of extracted.messages) {
          const id = messageId(message.source, message.meaning);
          const existing = messages.get(id);
          if (existing) existing.references.push(...message.references);
          else messages.set(id, message);
        }
      }
    }
  }

  visit(join(root, "src"));
  return { messages, diagnostics };
}
