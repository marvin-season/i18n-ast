import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import traverse, { type NodePath } from "@babel/traverse";
import { isMsg, literal, parseSource } from "./ast.ts";

export type Lookup = (
  file: string,
  specifier: string,
  name: string,
) => { path: NodePath; file: string } | undefined;

export function createLookup(root: string, directory: string): Lookup {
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

export function isDescriptor(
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
