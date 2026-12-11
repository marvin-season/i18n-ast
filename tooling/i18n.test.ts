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
import { messageId } from "../src/i18n/message.ts";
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
});

describe("published translations", () => {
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
