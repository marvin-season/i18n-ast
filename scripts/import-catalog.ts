import config from "../i18n.config.ts";

const { catalog } = config.adapter.importSnapshot();
console.log("已导入 SQLite · " + Object.keys(catalog.messages).length + " 条词条");
