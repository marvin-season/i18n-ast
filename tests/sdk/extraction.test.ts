import { expect, it } from "vitest";
import { messageId } from "@marvin-season/i18n-ast/core";
import { extractFile, transformTrans } from "@marvin-season/i18n-ast/extract";
import { mergeExtraction } from "@marvin-season/i18n-ast/catalog";
import { messagesFromCatalog } from "@marvin-season/i18n-ast/resources";

it("shares JSX bindings and placeholders between extraction and the loader transform", () => {
  const jsx = `import { Trans as Text } from "@marvin-season/i18n-ast";
    export const label = <Text>欢迎<strong>{name}</strong>！</Text>;`;
  const { messages, diagnostics } = extractFile(jsx, "label.tsx");
  expect(diagnostics).toEqual([]);
  expect(messages[0].source).toBe("欢迎{{name}}！");
  const output = transformTrans(jsx, "label.tsx");
  expect(output).toContain("TransValue as");
  expect(output).toContain('name={"name"} value={<strong>{name}</strong>}');
});

it("keeps JSON descriptor identity and reference locations through catalog sync", () => {
  const { messages, diagnostics } = extractFile(
    '{"title":{"$msg":"订单","meaning":"导航"}}',
    "menu.json",
  );
  expect(diagnostics).toEqual([]);
  const id = messageId("订单", "导航");
  const catalog = mergeExtraction(
    { schemaVersion: 2, messages: {}, revisions: [] },
    new Map([[id, messages[0]]]),
  );
  expect(catalog.messages[id].references).toEqual([
    { file: "menu.json", line: 1, column: 10 },
  ]);
  expect(messagesFromCatalog(catalog, { zh: { label: "中文" } }).zh[id]).toBe(
    "订单",
  );
});
