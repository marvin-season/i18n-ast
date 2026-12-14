# i18n-ast 开发指南

## 从哪里开始

在仓库根目录使用 pnpm 10.11.0 和 Node.js 22.18+（22.x）或 24.11+。首次运行 `pnpm install` 会编译 SDK。改 SDK 后先执行 `pnpm lib:build`，根应用和测试导入的是编译产物。直接运行 `pnpm test` 会自动重建。

| 任务                     | 先看这些文件                                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| 调整公开 API             | `packages/i18n-ast/package.json` 的 exports、对应入口和包内 README                                                      |
| 文案提取、插值、JSX 转换 | 包内 `src/extract.ts`、`message.ts`、`rich-message.ts` 和 `loader.cjs`                                                  |
| 词条、发布和持久化       | 包内 `src/catalog.ts`、`catalog-store.ts`、`catalog-query.ts` 和 `changes.ts`                                           |
| 管理页和示例             | `src/app/` 是路由，`src/components/` 是页面和词库管理，`src/lib/` 是导航、IndexedDB 和站点数据                         |

## 开发约定

- `packages/i18n-ast` 是发布包。根目录 `src` 模拟第三方使用方，只从公开入口导入 SDK。浏览器使用 `/admin` 和 `/catalog`，Node 配置加载留在 `/server`。
- 使用本包的 `t()`、`<Trans>`、`msg()` 或 JSON 的 `$msg` 标注文案。ID 取决于原文和 meaning。改提取规则时同时检查扫描结果、JSX 转换和最终渲染，保留变量名与标签配对。
- 语种来自配置和管理页，原文为 zh。新增语种从配置推导，避免在组件、查询或发布逻辑里写死目标语言。
- SDK 统一处理编辑、校验、分页、预览、发布和历史恢复。宿主实现 `CatalogAdapter.read` 和 `compareAndSet`，不要引入具体数据库驱动。写入按 editVersion 原子校验，冲突返回 409。重复发布不增加发布版本，历史恢复追加快照并保留草稿。
- 测试使用临时数据。不要覆盖真实词库、清空用户 IndexedDB 或手改 `dist/`、`out/`。变更 IndexedDB 结构时验证旧记录重开和多标签页并发写入。
- 只修改任务相关代码。样式用 Tailwind CSS，保留既有 class 顺序。UI 由用户手动检查，不启动无头 Chrome。未经要求不提交、不推送、不发布。

## 按改动验证

| 范围             | 命令与验收                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 示例开发         | `pnpm dev` 启动 Next.js，打开 `http://127.0.0.1:3000/zh`。词库管理在 `/zh/admin`。新增文案后刷新页面，开发服务会重新扫描       |
| 存储与管理       | `pnpm test tests/idb.test.ts tests/locales.test.tsx tests/sdk/consumer.test.ts`，覆盖并发、语种和 CLI                          |
| 静态构建         | `pnpm build` 用 Next.js 导出 `out/`。Pages 构建从 `configure-pages` 读取 `PAGES_BASE_PATH`（本仓库为 `/i18n-ast`）              |
| SDK 或跨模块改动 | `pnpm test`、`pnpm lint`。涉及发布入口或 CLI 时再跑 `pnpm test:package`，在临时目录安装真实 tarball 并构建静态站，无需发布 npm |
| 自定义存储       | 存储适配器属于 SDK。按包内 README 提供带 adapter 的 `i18n.config.ts`。本站只演示 IndexedDB。只检查引用用 `pnpm i18n:check`     |

修改公开行为时核对 [接入指南](packages/i18n-ast/README.md)、[安装指引](packages/i18n-ast/skills/i18n-ast-setup/SKILL.md)、[数据流](DESIGN.md) 和 [验收步骤](ITERATION.md) 中对应内容。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
