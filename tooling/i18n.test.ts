import { describe, expect, it } from "vitest";
import {
  mergeExtraction,
  manageMessage,
  parseCatalog,
  publishCatalog,
  saveMessage,
  serializeCatalog,
  type Catalog,
} from "../src/i18n/catalog.ts";
import { messageId, validateTranslation } from "../src/i18n/message.ts";
import { extractFile } from "./extract.ts";

const emptyCatalog: Catalog = { schemaVersion: 1, messages: {}, revisions: [] };

describe("translation extraction", () => {
  it("tracks the imported hook binding and reports dynamic calls", () => {
    const source = [
      'import { useTranslation as useProjectTranslation } from "@/i18n";',
      "function App() {",
      "  const { t: translate } = useProjectTranslation();",
      "  translate(`张三`);",
      '  translate("订单", { meaning: "导航菜单" });',
      '  translate("你好，{{name}}", { name: account.name });',
      "  translate(account.name);",
      '  function other(translate: (text: string) => void) { translate("忽略"); }',
      "}",
    ].join("\n");

    const { messages, diagnostics } = extractFile(source, "src/App.tsx");
    expect(messages.map(({ source, meaning }) => [source, meaning])).toEqual([
      ["张三", ""],
      ["订单", "导航菜单"],
      ["你好，{{name}}", ""],
    ]);
    expect(messages[0].references).toEqual([
      { file: "src/App.tsx", line: 4, column: 3 },
    ]);
    expect(diagnostics).toEqual([
      "src/App.tsx:7:3 t() 的原文必须是非空字符串字面量。",
    ]);
  });

  it("keeps identity separate from source position and disambiguates meaning", () => {
    const id = messageId("订单", "导航菜单");
    expect(id).not.toBe(messageId("订单", "商品列表"));
    const catalog = saveMessage(emptyCatalog, undefined, {
      source: "订单",
      meaning: "导航菜单",
      en: "Orders",
      references: [],
      archived: false,
    });
    const scan = new Map([
      [
        id,
        {
          source: "订单",
          meaning: "导航菜单",
          references: [{ file: "src/New.tsx", line: 7, column: 4 }],
        },
      ],
    ]);
    const synced = mergeExtraction(catalog, scan);
    expect(synced.messages[id]).toMatchObject({
      en: "Orders",
      references: [{ file: "src/New.tsx" }],
    });
    const removed = mergeExtraction(synced, new Map());
    expect(removed.messages[id]).toMatchObject({
      en: "Orders",
      archived: true,
      references: [],
    });
    expect(mergeExtraction(removed, scan).messages[id]).toMatchObject({
      en: "Orders",
      archived: false,
    });
  });

  it("extracts variables from Trans JSX using imported bindings", () => {
    const source = [
      'import { Trans as Text } from "@/i18n";',
      'const greeting = <Text meaning=" greeting ">',
      "  你好，<strong>{name}</strong>！请查看",
      '  <a href="/help">使用指南</a>。',
      "</Text>;",
      "const savePoint = <Text>Save Point {point}</Text>;",
      "const invalid = <Text>{point.label}</Text>;",
      "function Other(Text: unknown) { return <Text>忽略</Text>; }",
    ].join("\n");
    const { messages, diagnostics } = extractFile(source, "src/Greeting.tsx");
    expect(messages).toEqual([
      {
        source: "你好，<0>{{name}}</0>！请查看<1>使用指南</1>。",
        meaning: "greeting",
        references: [{ file: "src/Greeting.tsx", line: 2, column: 18 }],
      },
      {
        source: "Save Point {{point}}",
        meaning: "",
        references: [{ file: "src/Greeting.tsx", line: 6, column: 19 }],
      },
    ]);
    expect(diagnostics).toEqual([
      "src/Greeting.tsx:7:17 <Trans> 中请使用变量名或 transValue() 传入动态值。",
    ]);
  });
});

describe("published translations", () => {
  it("preserves the original component tags and checks their nesting", () => {
    const source = "<0>使用<1>指南</1></0><2/>";
    expect(() =>
      validateTranslation(source, "<2/><0><1>Guide</1></0>"),
    ).not.toThrow();
    expect(() => validateTranslation(source, "<0>Guide</0><2/>")).toThrow(
      "译文须保留原文中的编号标签",
    );
    expect(() =>
      validateTranslation(source, "<0><1>Guide</0></1><2/>"),
    ).toThrow("标签闭合位置无效");
  });

  it("validates placeholders and retains earlier revisions when clearing or removing a draft", () => {
    const source = "你好，{{name}}";
    const id = messageId(source);
    const message = {
      source,
      meaning: "",
      en: "Hello, {{name}}",
      references: [],
      archived: false,
    };
    expect(() =>
      saveMessage(emptyCatalog, undefined, { ...message, en: "Hello" }),
    ).toThrow("缺少占位符 name");
    const versionOne = publishCatalog(
      saveMessage(emptyCatalog, undefined, message),
    );
    const draft = saveMessage(versionOne, id, { ...message, en: "" });
    expect(draft.revisions).toBe(versionOne.revisions);

    const versionTwo = publishCatalog(draft);
    const deleted = manageMessage(versionTwo, id, "delete");
    expect(parseCatalog(serializeCatalog(deleted))).toEqual(deleted);
    expect(deleted.messages[id]).toBeUndefined();
    expect(deleted.revisions).toEqual([
      { version: 1, en: { [id]: message.en } },
      { version: 2, en: {} },
    ]);
  });
});
