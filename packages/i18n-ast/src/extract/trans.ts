import traverse, { type NodePath } from "@babel/traverse";
import { placeholderPattern, validateTranslation } from "../core/message.ts";
import {
  isProjectImport,
  literal,
  parseSource,
  translationModules,
} from "./ast.ts";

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

export function isTrans(path: NodePath) {
  if (!path.isJSXElement()) return false;
  const name = path.node.openingElement.name;
  return (
    name.type === "JSXIdentifier" && isProjectImport(path, name.name, "Trans")
  );
}

export function extractTrans(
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
