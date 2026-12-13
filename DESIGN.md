# 从源码到页面

## 词条身份

[提取器](packages/i18n-ast/src/extract.ts) 使用 Babel 追踪导入和变量绑定。它识别本包的 Hook、Trans 和 msg。普通 JSX 文本及直接从 react-i18next 导入的调用不会自动进入词库。命令按需执行，没有常驻扫描进程。

[messageId](packages/i18n-ast/src/message.ts) 将原文和去除首尾空白的 meaning 编码成 ID。路径、行列只用于定位。首页两个“订单”分别声明导航菜单和商品列表语义，因此可以独立翻译。同语义的重复引用合并。

- [首页](src/App.tsx) 用 msg 声明常量，在渲染时传入数量。JSON 的 $msg 采用同一结构，记录声明位置。
- [Trans](packages/i18n-ast/src/Trans.tsx) 把内联元素表示为编号标签，变量表示为具名占位符。译文可以重排它们，元素属性仍由源码控制。[构建入口](packages/i18n-ast/src/next.ts) 为 JSX 注入变量名。
- [Hook](packages/i18n-ast/src/useTranslation.ts) 根据 ID 查询资源。原文、语义和占位符是开发者与译者的共同约定。原文变化会产生新 ID。

## 同步与发布

```mermaid
flowchart LR
    Code[源码和 JSON 标记] --> Scan[scan]
    Scan --> Draft[SQLite 词条与引用]
    UI[管理页] --> API[词库接口]
    API --> Draft
    Draft --> Publish[发布预览与确认]
    Publish --> Versions[历史快照]
    Versions --> Live[最新译文]
    Versions --> Export[导出资源]
    Export --> Render[页面渲染]
    Live --> Render
    URL[路径语种] --> Render
```

[合并规则](packages/i18n-ast/src/catalog.ts) 保留同 ID 的译文。原来有引用、此次失去全部引用的词条自动归档。再次出现后恢复。管理页允许新增无引用词条。有引用的原文由源码维护。

[管理页](src/admin/CatalogAdmin.tsx) 通过 [接口](src/app/api/catalog/route.ts) 分页查询，写入携带 editVersion。编辑冲突时需要核对最新内容。草稿和已发布快照分开保存。相同内容重复发布沿用已有版本。恢复历史版本会保留草稿和原有历史。

## 路径和首屏

1. [重定向](next.config.ts) 处理旧地址。[语种校验](src/app/page-locales.ts) 对照当前配置检查 params.locale，不接受未登记的语种。
2. [页面布局](src/app/%5Blocale%5D/layout.tsx) 输出 html lang。[页面入口](src/app/DemoPage.tsx) 将同一语种传入 TranslationProvider。示例不读取语言 Cookie。
3. [资源读取](packages/i18n-ast/src/server.ts) 使用导出的中文表。目标语种默认来自最新 SQLite 快照，固定版本时来自导出文件。语种列表仍由运行时配置决定。
4. [页面导航](src/DemoHeader.tsx) 保留语种前缀。切换语言会发起新请求，组件内临时状态随页面重载重置。首页按当前语种生成 canonical，按全部配置语种生成 hreflang。英文使用英语标题和描述，其余使用中文。

## 包边界

SDK 提供 CLI、React 渲染、Next.js 转换、词库逻辑和可选 Node 接口。路由、页面、管理 UI 和部署数据归宿主所有。根示例代码不会随 npm 包发布。见 [SDK 指南](packages/i18n-ast/README.md)。
