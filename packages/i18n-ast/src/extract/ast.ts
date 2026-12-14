import { parse } from "@babel/parser";
import type { NodePath } from "@babel/traverse";
import { extname } from "node:path";

export const translationModules = [
  "@marvin-season/i18n-ast",
  "i18n-ast",
  "@/i18n",
];

export function isProjectImport(
  path: NodePath,
  name: string,
  importedName: string,
) {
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

export function isTranslationCall(path: NodePath) {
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

export function literal(node: NodePath["node"] | null | undefined) {
  if (node?.type === "StringLiteral") return node.value;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0].value.cooked;
  }
}

export function parseSource(code: string, file: string) {
  return parse(code, {
    sourceType: "unambiguous",
    plugins: extname(file).endsWith("x")
      ? ["typescript", "jsx"]
      : ["typescript"],
  });
}

export function isMsg(path: NodePath) {
  if (!path.isCallExpression()) return false;
  const callee = path.get("callee");
  return (
    callee.isIdentifier() && isProjectImport(callee, callee.node.name, "msg")
  );
}
