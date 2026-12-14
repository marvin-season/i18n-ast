# 从源码到页面

## 词条身份

[提取器](packages/i18n-ast/src/extract.ts) 使用 Babel 追踪导入和变量绑定。它识别本包的 Hook、Trans 和 msg。普通 JSX 文本及直接从 react-i18next 导入的调用不会自动进入词库。命令按需执行，没有常驻扫描进程。

[messageId](packages/i18n-ast/src/message.ts) 将原文和去除首尾空白的 meaning 编码成 ID。路径、行列只用于定位。例如“订单”可以用 `meaning: "导航菜单"` 和 `meaning: "商品列表"` 分别创建词条。原文和语义相同的引用会合并。

- 首页用 `t()`、`<Trans>` 和 `msg()` 声明文案，再在渲染时翻译。JSON 的 `$msg` 采用同一结构，提取器会记录声明位置。见 [首页](src/components/home/HomePage.tsx)、[订单数据](src/lib/orders.json) 和 [提取测试](tests/sdk/messages.test.tsx)。
- [Trans](packages/i18n-ast/src/Trans.tsx) 把内联元素表示为编号标签，变量表示为具名占位符。译文可以重排它们，元素属性仍由源码控制。[构建入口](packages/i18n-ast/src/next.ts) 为 JSX 注入变量名。
- [Hook](packages/i18n-ast/src/useTranslation.ts) 根据 ID 查询资源。原文、语义和占位符是开发者与译者的共同约定。原文变化会产生新 ID。

## 同步与发布

```mermaid
flowchart LR
    Code[源码和 JSON 标记] --> Scan[提取词条与引用]
    Scan --> Sync[CLI 同步]
    Scan --> Build[Next.js 构建]
    UI[词库管理页] --> Local[浏览器词库适配器]
    Sync --> Store[SDK 词库操作]
    Build --> Local
    Local --> Store
    Store --> Adapter[宿主提供的存储]
    Store --> IDB[IndexedDB]
    Adapter --> Host[宿主页面]
    IDB --> Static[本站静态页面]
    Copy[示例内置译文] --> Static
```

[合并规则](packages/i18n-ast/src/catalog.ts) 保留同 ID 的译文。原来有引用、此次失去全部引用的词条自动归档。再次出现后恢复。管理页允许新增无引用词条。有引用的原文由源码维护。

官网首页只展示产品介绍。词库管理在 `/{locale}/admin`，提供搜索、状态筛选和分页，读写走 IndexedDB。文件词库和 `CatalogAdapter` 属于 SDK，宿主自己选择存储。见 [词库管理组件](src/components/admin/CatalogAdmin.tsx) 和 [IndexedDB 实现](src/lib/catalog.ts)。

写入携带 `editVersion`，编辑冲突时需要核对最新内容。草稿和已发布快照分开保存。发布预览汇总所有目标语种。相同内容重复发布沿用已有版本，恢复历史版本会创建新的发布版本并保留草稿和原有历史。

## 页面语言和资源读取

- 本站读取路径首段，默认 `/zh`，并将未知语种跳回中文。它在服务端扫描源码生成原文表，从 IndexedDB 读取语种和最近发布的快照。见 [Next 配置](next.config.ts) 和 [站点入口](src/app/layout.tsx)。
- 宿主应用通过 `getTranslations` 读取自己的存储。指定固定版本时读取导出文件中的该版本。见 [资源读取](packages/i18n-ast/src/server.ts) 和 [接入指南](packages/i18n-ast/README.md)。
- 本站把内置译文叠加到页面资源中。已发布的词条优先，其次是内置译文，最后是中文原文。内置译文覆盖英、日、法、韩的部分文案。见 [示例内置译文](src/lib/site-copy.ts)。
- 首页在客户端切换语言并更新 URL 和 `<html lang>`，管理入口跳到 `/{locale}/admin`。购物车和会议页切换时用同一子路径打开新语种页面。见 [首页](src/components/home/HomePage.tsx) 和 [示例导航](src/components/examples/DemoHeader.tsx)。

## 包边界

SDK 提供 CLI、React 渲染、Next.js 转换、词库逻辑和可选 Node 接口。路由、页面、管理 UI 和部署数据归宿主所有。根示例代码不会随 npm 包发布。见 [SDK 指南](packages/i18n-ast/README.md)。
