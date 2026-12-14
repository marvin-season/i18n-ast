import type { ExtractedMessage } from "@marvin-season/i18n-ast/catalog";
import { scanSources } from "@marvin-season/i18n-ast/extract";

let cached: [string, ExtractedMessage][] | undefined;

export function loadSources() {
  if (cached) return cached;
  const { messages, diagnostics } = scanSources(process.cwd());
  if (diagnostics.length) throw new Error(diagnostics.join("\n"));
  const sources = [...messages];
  if (process.env.NODE_ENV === "production") cached = sources;
  return sources;
}
