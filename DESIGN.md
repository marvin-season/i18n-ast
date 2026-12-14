# 从源码到页面

## SDK 模块

`packages/i18n-ast` 作为一个 npm 包发布。源码按职责分目录，消费者只使用 package.json 声明的公开入口。

| 源码目录 | 公开入口 | 职责 |
| --- | --- | --- |
| [core](packages/i18n-ast/src/core) | `/core` | 词条 ID、插值、富文本校验和共享语种定义 |
| [react](packages/i18n-ast/src/react) | 根入口 | Provider、Hook 和 Trans 渲染 |
| [catalog](packages/i18n-ast/src/catalog) | `/catalog`、`/resources` | JSON 格式、词条操作、快照与页面资源 |
| [admin](packages/i18n-ast/src/admin) | `/admin` | 适配器契约、查询、管理命令、HTTP 处理和浏览器客户端 |
| [server](packages/i18n-ast/src/server) | `/server` | Node 配置加载、管理路由和已发布译文读取 |
| [extract](packages/i18n-ast/src/extract) | `/extract` | Babel 绑定分析、跨文件解析、JSX 与 JSON 提取、扫描 |
| [next](packages/i18n-ast/src/next) | `/next`、`/loader` | 注册构建转换，Loader 直接调用 JSX 转换模块 |
| [cli](packages/i18n-ast/src/cli) | `i18n-ast` 命令 | 扫描、检查、发布、导出与安装 Skill |

浏览器模块不依赖 Node 配置加载或源码提取。管理客户端只导入共享类型。服务端与 CLI 都通过同一个 store 使用宿主提供的适配器。

## 词条身份

[提取器](packages/i18n-ast/src/extract/index.ts) 使用 Babel 追踪导入和变量绑定。它识别本包的 Hook、Trans 和 msg。普通 JSX 文本及直接从 react-i18next 导入的调用不会自动进入词库。命令按需执行，没有常驻扫描进程。

[messageId](packages/i18n-ast/src/core/message.ts) 将原文和去除首尾空白的 meaning 编码成 ID。路径、行列只用于定位。例如“订单”可以用 `meaning: "导航菜单"` 和 `meaning: "商品列表"` 分别创建词条。原文和语义相同的引用会合并。

- 首页用 `t()`、`<Trans>` 和 `msg()` 声明文案，再在渲染时翻译。JSON 的 `$msg` 采用同一结构，提取器会记录声明位置。见 [首页](src/components/home/HomePage.tsx)和 [渲染测试](tests/locales.test.tsx)。
- [Trans](packages/i18n-ast/src/react/Trans.tsx) 把内联元素表示为编号标签，变量表示为具名占位符。译文可以重排它们，元素属性仍由源码控制。[构建入口](packages/i18n-ast/src/next/index.ts) 为 JSX 注入变量名。
- [Hook](packages/i18n-ast/src/react/useTranslation.ts) 根据 ID 查询资源。原文、语义和占位符是开发者与译者的共同约定。原文变化会产生新 ID。

## 官网数据流

```mermaid
flowchart LR
    Code[源码与标记] --> Scan[CLI scan]
    Scan --> Adapter[主项目 SQLite 适配器]
    Adapter --> DB[(data/catalog.sqlite)]
    DB -->|生成快照| File[catalog.json]
    File --> Resources[messagesFromCatalog]
    Config[语种配置] --> Resources
    Resources --> Static[静态站]
    File --> Editor[官网词库编辑器]
    Editor --> Download[下载 JSON]
    Editor -->|仅本地开发| API[SDK 管理接口]
    API --> Adapter
```

[合并规则](packages/i18n-ast/src/catalog/index.ts) 保留同 ID 译文。曾经有引用的词条失去所有引用后归档，再次出现时恢复。文件模式直接读取活跃词条的 translations。本站的 [Provider](src/lib/site/provider.tsx) 和静态路由共用 [语种配置](catalog/locales.json)。原文为 zh，未配置的语种不会根据词库数据自动添加。

首页的 [示例](src/components/home/Playground.tsx) 使用独立的 TranslationProvider 调整预览语言。[管理页](src/components/admin/CatalogPage.tsx) 在静态部署中使用内存编辑和 JSON 导出。

本地开发时，[Next 配置](next.config.ts) 额外识别 [route.mts](src/app/api/catalog/route.mts)，将 `/api/catalog/` 接到 SDK。编辑前读取最新词条和 editVersion，保存时通过客户端提交。CLI 和开发路由共用主项目的 [SQLite 适配器](scripts/catalog-sqlite.ts)。`messages` 和 `translations` 分别存储词条及各语种译文，`revisions` 保留发布历史，`catalog_state` 保存编辑版本和 JSON 摘要。写入在 `BEGIN IMMEDIATE` 事务内核对版本和摘要，更新数据库行并通过临时文件替换 JSON 快照。开发站点直接读取最新译文，无需发布快照。

## 可选持久化

宿主提供 CatalogAdapter，CLI 和运行时共用项目配置。存储状态只有 catalog 和 editVersion。写入时原子校验版本，冲突返回 409。语种仅取自配置，停用语种保留原有数据。发布预览按配置筛选目标语种。相同内容重复发布沿用已有版本，历史恢复创建新版本并保留草稿。前端使用 getTranslations 读取发布快照。

宿主把 SDK 的 GET 和 POST 挂载到管理路由。自定义界面通过 [createCatalogClient](packages/i18n-ast/src/admin/client.ts) 查询、编辑与发布，服务端 [catalogHandlers](packages/i18n-ast/src/server/index.ts) 调用同一套 [词库操作](packages/i18n-ast/src/admin/store.ts)。未配置 adapter 时，项目管理接口返回 404。SDK 默认使用 JSON，官网的 SQLite 适配器仅在主项目中配置。

详见 [接入指南](packages/i18n-ast/README.md)。
