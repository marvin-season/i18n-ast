# 从源码到页面

## 词条身份

[提取器](packages/i18n-ast/src/extract.ts) 使用 Babel 追踪导入和变量绑定。它识别本包的 Hook、Trans 和 msg。普通 JSX 文本及直接从 react-i18next 导入的调用不会自动进入词库。命令按需执行，没有常驻扫描进程。

[messageId](packages/i18n-ast/src/message.ts) 将原文和去除首尾空白的 meaning 编码成 ID。路径、行列只用于定位。例如“订单”可以用 `meaning: "导航菜单"` 和 `meaning: "商品列表"` 分别创建词条。原文和语义相同的引用会合并。

- 首页用 `t()`、`<Trans>` 和 `msg()` 声明文案，再在渲染时翻译。JSON 的 `$msg` 采用同一结构，提取器会记录声明位置。见 [首页](src/components/home/HomePage.tsx)和 [渲染测试](tests/locales.test.tsx)。
- [Trans](packages/i18n-ast/src/Trans.tsx) 把内联元素表示为编号标签，变量表示为具名占位符。译文可以重排它们，元素属性仍由源码控制。[构建入口](packages/i18n-ast/src/next.ts) 为 JSX 注入变量名。
- [Hook](packages/i18n-ast/src/useTranslation.ts) 根据 ID 查询资源。原文、语义和占位符是开发者与译者的共同约定。原文变化会产生新 ID。

## 默认 JSON 流程

```mermaid
flowchart LR
    Code[源码与标记] --> Scan[CLI scan]
    Scan --> File[catalog.json]
    File --> Resources[messagesFromCatalog]
    Config[语种配置] --> Resources
    Resources --> Static[静态站]
    File --> Editor[官网词库编辑器]
    Editor --> Download[下载 JSON]
```

[合并规则](packages/i18n-ast/src/catalog.ts) 保留同 ID 译文。曾经有引用的词条失去所有引用后归档，再次出现时恢复。文件模式直接读取活跃词条的 translations。本站的 [Provider](src/lib/site/provider.tsx) 和静态路由共用 [语种配置](catalog/locales.json)。原文为 zh，未配置的语种不会根据词库数据自动添加。

首页的 [示例](src/components/home/Playground.tsx) 使用独立的 TranslationProvider 调整预览语言。[管理页](src/components/admin/CatalogPage.tsx) 在内存中校验和编辑译文。导出后用下载文件更新项目词库并重新构建。

## 可选持久化

宿主提供 CatalogAdapter，CLI 和运行时共用项目配置。存储状态只有 catalog 和 editVersion。写入时原子校验版本，冲突返回 409。语种仅取自配置，停用语种保留原有数据。发布预览按配置筛选目标语种。相同内容重复发布沿用已有版本，历史恢复创建新版本并保留草稿。前端使用 getTranslations 读取发布快照。

详见 [接入指南](packages/i18n-ast/README.md)。
