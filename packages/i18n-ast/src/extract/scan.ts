import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import type { Catalog, ExtractedMessage } from "../catalog/index.ts";
import { messageId } from "../core/message.ts";
import { createLookup } from "./descriptors.ts";
import { extractSource } from "./source.ts";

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
