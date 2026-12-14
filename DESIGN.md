# 从源码到页面

## 词条身份

[提取器](packages/i18n-ast/src/extract.ts) 使用 Babel 追踪导入和变量绑定。它识别本包的 Hook、Trans 和 msg。普通 JSX 文本及直接从 react-i18next 导入的调用不会自动进入词库。命令按需执行，没有常驻扫描进程。

[messageId](packages/i18n-ast/src/message.ts) 将原文和去除首尾空白的 meaning 编码成 ID。路径、行列只用于定位。例如“订单”可以用 `meaning: "导航菜单"` 和 `meaning: "商品列表"` 分别创建词条。原文和语义相同的引用会合并。

- 首页用 `t()`、`<Trans>` 和 `msg()` 声明文案，再在渲染时翻译。JSON 的 `$msg` 采用同一结构，提取器会记录声明位置。见 [首页](src/App.tsx) 和 [提取测试](tests/sdk/messages.test.tsx)。
- [Trans](packages/i18n-ast/src/Trans.tsx) 把内联元素表示为编号标签，变量表示为具名占位符。译文可以重排它们，元素属性仍由源码控制。[构建入口](packages/i18n-ast/src/next.ts) 为 JSX 注入变量名。
- [Hook](packages/i18n-ast/src/useTranslation.ts) 根据 ID 查询资源。原文、语义和占位符是开发者与译者的共同约定。原文变化会产生新 ID。

## 同步与发布

```mermaid
flowchart LR
    Code[源码和 JSON 标记] --> Scan[提取词条与引用]
    Scan --> Sync[CLI 同步]
    Scan --> Build[Vite 构建]
    UI[词库管理页] --> API[Next.js 词库 API]
    UI --> Local[浏览器词库适配器]
    Sync --> Store[SDK 词库操作]
    API --> Store
    Build --> Local
    Local --> Store
    Store --> Adapter[宿主提供的存储]
    Store --> IDB[IndexedDB]
    Adapter --> Next[Next.js 页面]
    IDB --> Static[静态页面]
    Copy[示例内置译文] --> Next
    Copy --> Static
```

[合并规则](packages/i18n-ast/src/catalog.ts) 保留同 ID 的译文。原来有引用、此次失去全部引用的词条自动归档。再次出现后恢复。管理页允许新增无引用词条。有引用的原文由源码维护。

官网首页只展示产品介绍。词库管理在 `/{locale}/admin`，提供搜索、状态筛选和分页。两种部署复用管理组件，分别由 Next.js 接口和浏览器内的适配器处理读写。见 [词库管理组件](src/admin/CatalogAdmin.tsx)、[语种管理页](src/app/%5Blocale%5D/admin/page.tsx)、[Next.js 路由](src/app/api/catalog/route.ts) 和 [IndexedDB 实现](src/static/catalog.ts)。

写入携带 `editVersion`，编辑冲突时需要核对最新内容。草稿和已发布快照分开保存。发布预览汇总所有目标语种。相同内容重复发布沿用已有版本，恢复历史版本会创建新的发布版本并保留草稿和原有历史。

## 页面语言和资源读取

- Next.js 用首段路径选择语言，按运行时语种配置校验并设置 `<html lang>`。原文来自导出资源，目标语种默认读宿主存储的最新发布快照。指定固定版本时读取导出文件中的该版本。见 [语种校验](src/app/page-locales.ts)、[页面布局](src/app/%5Blocale%5D/layout.tsx) 和 [资源读取](packages/i18n-ast/src/server.ts)。
- 静态站读取 `?page=` 中的路径，默认 `/zh`，并将未知语种跳回中文。它用构建时扫描结果生成原文表，从 IndexedDB 读取语种和最近发布的快照。见 [Vite 配置](vite.pages.ts) 和 [静态入口](src/static/main.tsx)。
- 两种部署都将内置译文叠加到页面资源中。已发布的词条优先，其次是内置译文，最后是中文原文。内置译文覆盖英、日、法、韩的部分文案。见 [示例内置译文](src/site-copy.ts)。
- 首页在客户端切换语言并更新 URL 和 `<html lang>`，管理入口跳到 `/{locale}/admin`。购物车和会议页切换时用同一子路径打开新语种页面。Next.js 首页按路径语种生成 canonical，按当前语种配置生成 hreflang，标题和描述使用内置译文。见 [首页](src/App.tsx)、[示例导航](src/DemoHeader.tsx) 和 [首页元数据](src/app/home-metadata.ts)。

## 包边界

SDK 提供 CLI、React 渲染、Next.js 转换、词库逻辑和可选 Node 接口。路由、页面、管理 UI 和部署数据归宿主所有。根示例代码不会随 npm 包发布。见 [SDK 指南](packages/i18n-ast/README.md)。
