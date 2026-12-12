# i18n-ast 设计与原理

## 设计目标

开发者在组件里直接写中文，译文由管理页集中维护。源码中的调用可以定位到具体文件和行列，译文草稿可以独立保存，首页按已发布版本渲染。这样，移动组件或复用原文时可以沿用现有译文，保存草稿也不会改变用户看到的文案。

## 整体架构

```mermaid
flowchart TD
    Source["组件源码中的 t() 与 Trans"]
    AST["Babel AST 提取"]
    Sync["pnpm i18n:sync"]
    Draft[("SQLite 词条、草稿译文与源码引用")]
    Admin["词库管理页 /admin"]
    Snapshot[("SQLite 已发布的多语种快照")]
    Export["pnpm i18n:export"]
    Bundle["构建产物 messages.json"]
    Home["Next.js 首页"]
    Cookie["i18nextLng Cookie"]
    Render["i18next 查找译文并渲染"]

    Source --> AST
    AST --> Sync --> Draft
    Admin -->|保存译文| Draft
    Draft -->|在管理页发布| Snapshot
    AST -->|中文原文| Export
    Snapshot -->|选定版本的译文| Export
    Export --> Bundle
    Snapshot -->|默认模式读取最新版本| Home
    Bundle -->|中文原文与固定版本译文| Home
    Cookie -->|确定首屏语言| Home
    Home --> Render
```

## 源码提取与词条身份

组件从 `@marvin-season/i18n-ast` 导入 `useTranslation`，可解构 `t` 或通过 Hook 返回对象的 `.t()` 调用。提取器用 Babel 的作用域绑定追溯被调用的函数，确定它来自这一处导入。普通字符串和无表达式的模板字符串可以静态提取，动态内容通过内联对象传给具名占位符。提取器发现无效的调用时会报告文件、行和列，`i18n:sync` 会在写入 SQLite 前终止。 [提取器](packages/i18n-ast/src/extract.ts) · [同步命令](packages/i18n-ast/src/cli.ts)

```tsx
t("你好，{{name}}", { name });
t("订单", { meaning: "导航菜单" });
t("订单", { meaning: "商品列表" });
```

提取器和运行时共享 `messageId(source, meaning)`。ID 由原文和去掉首尾空白的 `meaning` 生成。同一句「订单」可以按语义分别译为 `Orders` 和 `Order`。相同原文和语义的多次调用共用一个词条，每次调用的文件、行和列分别记录。 [词条 ID](packages/i18n-ast/src/message.ts) · [首页示例](src/App.tsx)

`<Trans>` 使用同一套词条身份规则。提取器按 JSX 的空白规则拼接原文，以数字标签记录内联组件，以具名占位符记录直接使用的变量。同步时会记录 `<Trans>` 在源码中的位置。Next.js 构建使用同一套 AST 解析逻辑为直接使用的变量保留占位符名称。 [提取器](packages/i18n-ast/src/extract.ts) · [构建配置](next.config.ts)

| 源码变化                     | 执行同步后的结果                   |
| ---------------------------- | ---------------------------------- |
| 移动同一调用                 | 更新引用位置，保留译文             |
| 增加一处相同原文和语义的调用 | 同一词条多一处引用                 |
| 改成尚未收录的原文或语义     | 新增待翻译词条                     |
| 移除最后一处引用             | 归档此前由源码引用的词条，保留译文 |
| 恢复已归档词条的源码调用     | 恢复为活跃词条，沿用已有译文       |

管理页显示 SQLite 中最近一次同步的引用列表。首页的导航和帮助说明都使用 `<Trans>词库管理</Trans>`。运行 `pnpm i18n:sync` 后点击「刷新词库」，就能在同一词条看到这两处引用。引用位置变化无需发布译文。 [同步合并规则](packages/i18n-ast/src/catalog.ts) · [管理页](src/admin/CatalogAdmin.tsx)

## 草稿、发布与并发编辑

SQLite 以 `messages`、`translations` 和 `source_references` 保存当前词条、各语种译文草稿和源码引用。发布时，系统把未归档且有译文的词条写入 `revisions` 和 `revision_translations`。新快照与上一个版本内容相同时沿用原版本。历史快照独立保存，后续编辑、归档或删除词条不会改写它们。 [词库规则](packages/i18n-ast/src/catalog.ts) · [SQLite 存储](packages/i18n-ast/src/server/catalog-db.ts)

```mermaid
sequenceDiagram
    actor Editor as 编辑者
    participant Admin as 词库管理页
    participant API as /api/catalog
    participant DB as SQLite

    Admin->>API: 读取词库
    API->>DB: 筛选分页，读取当前页译文和 editVersion
    DB-->>API: 返回当页数据、总数和全局统计
    API-->>Admin: 返回当前页和 editVersion
    Editor->>Admin: 填写译文并保存
    Admin->>API: 提交 save 和 editVersion
    alt 编辑版本已过期
        API-->>Admin: HTTP 409，提示刷新词库
    else 占位符校验失败
        API-->>Admin: HTTP 422，提示缺失或多余的占位符
    else 校验通过
        API->>DB: 在事务中保存草稿
        API-->>Admin: 返回当前页和 editVersion
    end
    Editor->>Admin: 草稿保存后点击发布词库
    Admin->>API: 提交 publish 和 editVersion
    API->>DB: 校验编辑版本，有内容变更时追加快照
    API-->>Admin: 返回当前发布版本
```

有源码引用的词条以源码为准，管理页只编辑译文。保存和发布都会校验具名占位符与编号标签。译文可以调整它们的位置，须保留原有名称和编号标签的闭合形式。发布版本表示用户可见的多语种快照，`editVersion` 用于发现同步或其他编辑造成的写入冲突。 [词库 API](src/app/api/catalog/route.ts) · [占位符校验](packages/i18n-ast/src/message.ts)

## 首页怎样取词与切换语言

`pnpm dev` 和 `pnpm build` 会先导出 `src/i18n/generated/messages.json`。中文资源来自源码提取，各语种译文来自选中的发布快照。默认运行时读取 SQLite 的最新多语种快照，所以发布后刷新即可生效。`I18N_REVISION=<版本号>` 在构建时固定多语种快照，`I18N_REVISION=0` 只显示源码原文。 [导出脚本](packages/i18n-ast/src/cli.ts) · [首页渲染入口](src/app/page.tsx)

```mermaid
flowchart TD
    Request["请求首页"]
    Language["/en 使用英文，其他语种读取 Cookie<br/>缺失或无效时使用 zh"]
    Version{"构建时指定了 I18N_REVISION？"}
    Live["从 SQLite 读取最新多语种快照"]
    Pinned["使用 messages.json 中的固定版本译文"]
    Provider["用首屏语言和多语种资源初始化 TranslationProvider"]
    SSR["服务端生成首屏 HTML<br/>浏览器以相同语言接管"]
    Change["用户切换语言"]
    Save["更新页面文案、html lang 和 Cookie"]

    Request --> Language --> Version
    Version -->|默认| Live --> Provider
    Version -->|固定版本| Pinned --> Provider
    Provider --> SSR --> Change --> Save
    Save -->|下次刷新| Request
```

运行时，`t()` 和 `<Trans>` 都根据词条 ID 查询当前语言。译文缺失时回退到中文资源，再以源码原文兜底。`<Trans>` 按译文中的编号标签重组 JSX，保留源码定义的元素属性。 [翻译入口](packages/i18n-ast/src/index.ts) · [Trans](packages/i18n-ast/src/Trans.tsx)

管理页与首页共用 [语种配置](catalog/locales.json)，后台新增语种会更新该文件。根布局和首页按配置校验 Cookie 并确定首屏语言。切换语言时，宿主 `DemoHeader` 监听当前语种，更新 `html lang` 并写入 Cookie，下一次请求即可用同一种语言生成首屏。 [根布局](src/app/layout.tsx) · [TranslationProvider](packages/i18n-ast/src/TranslationProvider.tsx)
