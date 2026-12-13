import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { parse, parseExpression } from "@babel/parser";
import traverse from "@babel/traverse";
import type { NodePath } from "@babel/traverse";
import {
  messageId,
  placeholderPattern,
  placeholders,
  validateTranslation,
} from "./message.ts";
import { isDeepStrictEqual } from "node:util";
import type { Catalog, ExtractedMessage } from "./catalog.ts";

const translationModules = ["@marvin-season/i18n-ast", "i18n-ast", "@/i18n"];

function isProjectImport(path: NodePath, name: string, importedName: string) {
  const binding = path.scope.getBinding(name)?.path;
  if (
    !binding?.isImportSpecifier() ||
    !binding.parentPath.isImportDeclaration()
  ) {
    return false;
  }
  const imported = binding.node.imported;
  return (
    (imported.type === "Identifier" ? imported.name : imported.value) ===
      importedName &&
    translationModules.includes(binding.parentPath.node.source.value)
  );
}

function isTranslationCall(path: NodePath) {
  if (!path.isCallExpression()) return false;
  const callee = path.get("callee");
  if (
    callee.isMemberExpression() &&
    (callee.node.computed
      ? literal(callee.node.property) === "t"
      : callee.get("property").isIdentifier({ name: "t" }))
  ) {
    const object = callee.get("object");
    const binding = object.isIdentifier()
      ? object.scope.getBinding(object.node.name)
      : undefined;
    const init =
      binding?.constant &&
      binding.path.isVariableDeclarator() &&
      binding.path.get("id").isIdentifier()
        ? binding.path.get("init")
        : object;
    if (!init.isCallExpression()) return false;
    const hook = init.get("callee");
    return (
      hook.isIdentifier() &&
      isProjectImport(hook, hook.node.name, "useTranslation")
    );
  }
  if (!callee.isIdentifier()) return false;
  const binding = path.scope.getBinding(callee.node.name);
  if (!binding?.constant || !binding.path.isVariableDeclarator()) return false;

  const pattern = binding.path.get("id");
  const initializer = binding.path.get("init");
  if (!pattern.isObjectPattern() || !initializer.isCallExpression())
    return false;
  const hook = initializer.get("callee");
  if (
    !hook.isIdentifier() ||
    !isProjectImport(hook, hook.node.name, "useTranslation")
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

function jsxText(value: string) {
  // Match the JSX transform's treatment of indentation and line breaks.
  const lines = value.split(/\r\n|\n|\r/);
  const lastContent = lines.findLastIndex((line) => /[^ \t]/.test(line));
  return lines
    .map((line, index) => {
      let text = line.replaceAll("\t", " ");
      if (index > 0) text = text.replace(/^ +/, "");
      if (index < lines.length - 1) text = text.replace(/ +$/, "");
      return text && index < lastContent ? text + " " : text;
    })
    .join("");
}

function isTrans(path: NodePath) {
  if (!path.isJSXElement()) return false;
  const name = path.node.openingElement.name;
  return (
    name.type === "JSXIdentifier" && isProjectImport(path, name.name, "Trans")
  );
}

function extractTrans(
  path: NodePath,
  onVariable?: (name: string, start: number, end: number) => void,
) {
  const meaning = path.isJSXElement()
    ? path.node.openingElement.attributes.reduce((meaning, attribute) => {
        if (attribute.type === "JSXAttribute" && attribute.name.name === "key")
          return meaning;
        if (
          attribute.type !== "JSXAttribute" ||
          attribute.name.name !== "meaning"
        ) {
          throw new Error("<Trans> 仅支持 meaning 和 key 属性。");
        }
        const value = attribute.value;
        const text = literal(
          value?.type === "JSXExpressionContainer" ? value.expression : value,
        );
        if (text == null) throw new Error("meaning 须为字符串字面量。");
        return text.trim();
      }, "")
    : "";
  let nextIndex = 0;
  type Variable = { name: string; start: number; end: number };
  const variables: Variable[] = [];
  let wrappedVariable: (Variable & { variableIndex: number }) | undefined;

  function readText(value: string) {
    if (/\{\{|\}\}|<\/?\d+(?:\/|>)/.test(value)) {
      throw new Error("<Trans> 中的占位符由 JSX 生成。");
    }
    return value;
  }

  function readChildren(parent: NodePath): string {
    if (!parent.isJSXElement() && !parent.isJSXFragment()) return "";
    return parent
      .get("children")
      .map((child) => {
        if (child.isJSXText()) return readText(jsxText(child.node.value));
        if (child.isJSXExpressionContainer()) {
          const expression = child.get("expression");
          if (expression.isJSXEmptyExpression()) return "";
          const text = literal(expression.node);
          if (text != null) return readText(text);
          if (expression.isJSXElement() || expression.isJSXFragment()) {
            return readElement(expression);
          }
          if (
            expression.isIdentifier() &&
            /^[a-zA-Z_]\w*$/.test(expression.node.name)
          ) {
            const { name, start, end } = expression.node;
            variables.push({ name, start: start!, end: end! });
            return `{{${name}}}`;
          }
          throw new Error("<Trans> 中请先将动态值赋给变量，再使用变量名。");
        }
        if (child.isJSXElement() || child.isJSXFragment())
          return readElement(child);
        throw new Error("<Trans> 须使用可静态提取的 JSX 子节点。");
      })
      .join("");
  }

  function readElement(element: NodePath): string {
    if (isTrans(element)) throw new Error("<Trans> 须独立声明一条文案。");
    if (
      element.isJSXElement() &&
      element.node.openingElement.attributes.some(
        (attribute) =>
          attribute.type === "JSXSpreadAttribute" ||
          (attribute.type === "JSXAttribute" &&
            attribute.name.name === "children"),
      )
    ) {
      throw new Error("<Trans> 内的标签须直接声明子节点，属性须显式传入。");
    }
    const index = nextIndex++;
    const firstVariable = variables.length;
    const children = readChildren(element);
    const variable = variables[firstVariable];
    if (index === 0 && variable && children === `{{${variable.name}}}`) {
      wrappedVariable = {
        name: variable.name,
        start: element.node.start!,
        end: element.node.end!,
        variableIndex: firstVariable,
      };
    }
    return children ? `<${index}>${children}</${index}>` : `<${index}/>`;
  }

  let source = readChildren(path);
  const slot = wrappedVariable;
  // A single element around a variable can use the existing named slot.
  if (
    nextIndex === 1 &&
    slot &&
    [...source.matchAll(placeholderPattern)].filter(
      ([, name]) => name === slot.name,
    ).length === 1
  ) {
    const { name, variableIndex } = slot;
    source = source.replace(`<0>{{${name}}}</0>`, `{{${name}}}`);
    variables[variableIndex] = slot;
  }
  if (!source.trim()) throw new Error("<Trans> 须提供非空原文。");
  validateTranslation(source, "");
  for (const { name, start, end } of variables) onVariable?.(name, start, end);
  return { source, meaning };
}

function parseSource(code: string, file: string) {
  return parse(code, {
    sourceType: "unambiguous",
    plugins: extname(file).endsWith("x")
      ? ["typescript", "jsx"]
      : ["typescript"],
  });
}

export function transformTrans(code: string, file: string) {
  // Escaped import specifiers still need to be decoded by Babel.
  if (
    !translationModules.some((name) => code.includes(name)) &&
    !code.includes("\\")
  )
    return code;
  const ast = parseSource(code, file);
  const edits: { start: number; end: number; text: string }[] = [];
  let marker: string | undefined;

  traverse(ast, {
    JSXElement(path) {
      if (!isTrans(path)) return;
      const tag = path.node.openingElement.name;
      if (tag.type !== "JSXIdentifier") return;
      extractTrans(path, (name, start, end) => {
        if (!marker) {
          marker = path.scope
            .getProgramParent()
            .generateUidIdentifier("TransValue").name;
          const importStart = path.scope.getBinding(tag.name)!.path.node.start!;
          edits.push({
            start: importStart,
            end: importStart,
            text: `TransValue as ${marker}, `,
          });
        }
        edits.push({
          start,
          end,
          text: `<${marker} name={${JSON.stringify(name)}} value={${code.slice(start, end)}} />`,
        });
      });
    },
  });

  return edits
    .sort((left, right) => right.start - left.start)
    .reduce(
      (result, { start, end, text }) =>
        result.slice(0, start) + text + result.slice(end),
      code,
    );
}

function isMsg(path: NodePath) {
  if (!path.isCallExpression()) return false;
  const callee = path.get("callee");
  return (
    callee.isIdentifier() && isProjectImport(callee, callee.node.name, "msg")
  );
}

function extractJson(code: string, file: string) {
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

type Lookup = (
  file: string,
  specifier: string,
  name: string,
) => { path: NodePath; file: string } | undefined;

function createLookup(root: string, directory: string): Lookup {
  const cache = new Map<string, Map<string, NodePath>>();
  return (from, specifier, name) => {
    if (!specifier.startsWith(".") && !specifier.startsWith("@/")) return;
    const base = specifier.startsWith("@/")
      ? resolve(directory, specifier.slice(2))
      : resolve(root, dirname(from), specifier);
    if (relative(directory, base).startsWith("..")) return;
    const extensions = [".ts", ".tsx", ".js", ".jsx", ".json"];
    const target = [
      base,
      ...extensions.map((ext) => base + ext),
      ...extensions.map((ext) => join(base, "index" + ext)),
    ].find((path) => extensions.includes(extname(path)) && existsSync(path));
    if (!target) return;
    const file = relative(root, target);
    if (!cache.has(file)) {
      const entries = new Map<string, NodePath>();
      const code = readFileSync(target, "utf8");
      const ast = parseSource(
        file.endsWith(".json") ? "export default " + code : code,
        file,
      );
      traverse(ast, {
        ExportDefaultDeclaration(path) {
          entries.set("default", path.get("declaration"));
        },
        ExportNamedDeclaration(path) {
          const declaration = path.get("declaration");
          if (!declaration.isVariableDeclaration()) return;
          for (const item of declaration.get("declarations")) {
            const id = item.get("id");
            const init = item.get("init");
            if (id.isIdentifier() && init.isExpression())
              entries.set(id.node.name, init);
          }
        },
      });
      cache.set(file, entries);
    }
    const path = cache.get(file)?.get(name);
    if (path) return { path, file };
  };
}

function isDescriptor(
  path: NodePath,
  file: string,
  lookup?: Lookup,
  keys: string[] = [],
  seen = new Set<NodePath>(),
): boolean {
  if (seen.has(path)) return false;
  const visited = new Set(seen).add(path);
  const check = (value: NodePath, rest = keys) =>
    isDescriptor(value, file, lookup, rest, visited);
  if (isMsg(path)) return keys.length === 0;
  if (path.isTSAsExpression() || path.isTSSatisfiesExpression())
    return check(path.get("expression"));
  if (path.isMemberExpression()) {
    const prop = path.node.property;
    const key =
      !path.node.computed && prop.type === "Identifier"
        ? prop.name
        : prop.type === "NumericLiteral"
          ? String(prop.value)
          : literal(prop);
    return key != null && check(path.get("object"), [key, ...keys]);
  }
  if (path.isObjectExpression()) {
    for (const prop of path.get("properties")) {
      if (!prop.isObjectProperty() || prop.node.computed) continue;
      const key = prop.node.key;
      const name = key.type === "Identifier" ? key.name : literal(key);
      if (!keys.length && name === "$msg" && file.endsWith(".json"))
        return true;
      if (keys.length && name === keys[0])
        return check(prop.get("value"), keys.slice(1));
    }
  }
  if (path.isArrayExpression()) {
    const items = path.get("elements");
    if (keys[0] === "*")
      return (
        items.length > 0 &&
        items.every((item) => item.isExpression() && check(item, keys.slice(1)))
      );
    const item = items[Number(keys[0])];
    return !!item?.isExpression() && check(item, keys.slice(1));
  }
  if (!path.isIdentifier()) return false;
  const binding = path.scope.getBinding(path.node.name);
  if (!binding || (!binding.constant && binding.kind !== "module"))
    return false;
  const ref = binding.path;
  if (ref.isVariableDeclarator() && ref.get("id").isIdentifier()) {
    const init = ref.get("init");
    return init.isExpression() && check(init);
  }
  if (
    (ref.isImportSpecifier() || ref.isImportDefaultSpecifier()) &&
    ref.parentPath.isImportDeclaration()
  ) {
    const imported = ref.isImportSpecifier() ? ref.node.imported : undefined;
    const name = imported
      ? imported.type === "Identifier"
        ? imported.name
        : imported.value
      : "default";
    const target = lookup?.(file, ref.parentPath.node.source.value, name);
    return (
      !!target && isDescriptor(target.path, target.file, lookup, keys, visited)
    );
  }
  if (
    binding.kind === "param" &&
    ref.key === 0 &&
    ref.parentPath.isFunction()
  ) {
    const call = ref.parentPath.parentPath;
    if (!call.isCallExpression()) return false;
    const method = call.get("callee");
    if (
      method.isMemberExpression() &&
      method.get("property").isIdentifier({ name: "map" })
    )
      return check(method.get("object"), ["*", ...keys]);
  }
  return false;
}

export function extractFile(code: string, file: string) {
  return extractSource(code, file);
}

function extractSource(code: string, file: string, lookup?: Lookup) {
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

export function scanSources(root: string, directory = "src") {
  const lookup = createLookup(root, resolve(root, directory));
  const messages = new Map<string, ExtractedMessage>();
  const diagnostics: string[] = [];

  function visit(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort(
      (a, b) => a.name.localeCompare(b.name, "en"),
    )) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!["node_modules", ".git", ".next", "dist"].includes(entry.name))
          visit(path);
      } else if (
        entry.isFile() &&
        /\.(?:[jt]sx?|json)$/.test(entry.name) &&
        !/\.(?:d\.ts|(?:test|spec)\.[jt]sx?)$/.test(entry.name)
      ) {
        const file = relative(root, path).replaceAll("\\", "/");
        const extracted = extractSource(
          readFileSync(path, "utf8"),
          file,
          lookup,
        );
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

  visit(resolve(root, directory));
  return { messages, diagnostics };
}

export function pendingChanges(
  catalog: Catalog,
  extracted: Map<string, ExtractedMessage>,
) {
  const changes: string[] = [];
  for (const [id, message] of extracted) {
    const previous = catalog.messages[id];
    if (
      !previous ||
      !isDeepStrictEqual(previous.references, message.references)
    ) {
      const ref = message.references[0];
      changes.push(
        `${previous ? "引用变化" : "新增"} · ${message.source} · ${ref.file}:${ref.line}:${ref.column} (${previous?.references.length ?? 0} → ${message.references.length})`,
      );
    }
  }
  for (const [id, message] of Object.entries(catalog.messages)) {
    if (message.references.length && !extracted.has(id))
      changes.push("归档 · " + message.source);
  }
  return changes;
}
