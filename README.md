# i18n-ast

[SDK 接入指南](packages/i18n-ast/README.md) · [数据流](DESIGN.md) · [验收](ITERATION.md)

根应用是使用 SDK 的 Next.js 静态官网。使用 Node.js 22.18+（22.x）或 24.11+ 和 pnpm 10.11.0。

```sh
pnpm install
pnpm dev
```

打开 [中文首页](http://127.0.0.1:3000/zh/) 或 [词库管理](http://127.0.0.1:3000/zh/admin/)。首页提供 SDK 安装命令和可切换语种、数量的 JSX 示例。

## 翻译官网

1. 在源码里用 `t()`、`<Trans>` 或 `msg()` 标记文案，运行 `pnpm i18n:sync` 同步到 SQLite。启动 `pnpm dev` 时也会自动扫描。
2. 本地运行 `pnpm dev`，在管理页选择目标语种、编辑译文并点击「保存词条」。保存后译文写入 SQLite，并自动生成 `catalog.json` 供开发站点热更新和静态构建使用。遇到版本冲突时，先复制译文，刷新后核对再保存。
3. 运行 `pnpm i18n:check` 检查引用。语种列表由 [catalog/locales.json](catalog/locales.json) 定义。新增目标语种时修改配置、补充译文并重新构建，未翻译的文案回退到原文。

## 本地存储

主项目在 [i18n.config.ts](i18n.config.ts) 中配置 [SQLite 适配器](scripts/catalog-sqlite.ts)。使用 Node 内置的 `node:sqlite`，无需启动数据库服务。Node 22 可能输出实验性功能提示。

- 首次读取会将现有 `catalog.json` 导入 `data/catalog.sqlite`，保留译文、引用、归档状态和发布历史。数据库由 Git 忽略，提交译文时包含生成的 `catalog.json` 即可。
- 后续编辑和扫描共用数据库。切换分支或拉取代码后，如果 JSON 快照发生变化，适配器会阻止写入以保护新文件。核对内容后，运行 `pnpm i18n:import` 用当前 JSON **替换本地数据库中的词库**，然后刷新管理页。此命令不会合并两个版本。

## 静态部署

静态预览和 GitHub Pages 没有写入接口。管理页修改只保留到离开或刷新，可导出完整 JSON。线上译文随下一次构建部署更新。

`pnpm build` 生成 out，`pnpm start` 预览本地构建。GitHub 仓库的 Settings → Pages → Source 选择 GitHub Actions。[工作流](.github/workflows/pages.yml) 在推送到 master 或手动运行时检查词库、执行 lint 和测试，再按 Pages 提供的基础路径构建并部署。可用 `PAGES_BASE_PATH=/i18n-ast pnpm build` 生成项目子路径版本。
