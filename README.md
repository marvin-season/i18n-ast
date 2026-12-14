# i18n-ast

[SDK 接入指南](packages/i18n-ast/README.md) · [数据流](DESIGN.md) · [验收](ITERATION.md)

根应用是使用 SDK 的 Next.js 静态官网。使用 Node.js 22.18+（22.x）或 24.11+ 和 pnpm 10.11.0。

```sh
pnpm install
pnpm dev
```

打开 [中文首页](http://127.0.0.1:3000/zh/) 或 [词库管理](http://127.0.0.1:3000/zh/admin/)。首页提供 SDK 安装命令和可切换语种、数量的 JSX 示例。

## 翻译官网

1. 在源码里用 `t()`、`<Trans>` 或 `msg()` 标记文案，运行 `pnpm i18n:sync` 同步根目录的 `catalog.json`。
2. 本地运行 `pnpm dev`，在管理页选择目标语种、编辑译文并点击「保存词条」。保存后直接写入根目录的 `catalog.json`，开发站点自动更新。遇到版本冲突时，先复制译文，刷新后核对再保存。
3. 运行 `pnpm i18n:check` 检查引用。语种列表由 [catalog/locales.json](catalog/locales.json) 定义。新增目标语种时修改配置、补充译文并重新构建，未翻译的文案回退到原文。

[文件适配器](scripts/catalog-file.ts) 由主项目通过 [i18n.config.ts](i18n.config.ts) 配置。扫描和管理页共用词库。编辑版本保存在 Git 忽略的 `catalog.json.local`，提交译文只需包含 `catalog.json`。

## 静态部署

静态预览和 GitHub Pages 没有写入接口。管理页修改只保留到离开或刷新，可导出完整 JSON。线上译文随下一次构建部署更新。

`pnpm build` 生成 out，`pnpm start` 预览本地构建。GitHub 仓库的 Settings → Pages → Source 选择 GitHub Actions。[工作流](.github/workflows/pages.yml) 在推送到 master 或手动运行时检查词库、执行 lint 和测试，再按 Pages 提供的基础路径构建并部署。可用 `PAGES_BASE_PATH=/i18n-ast pnpm build` 生成项目子路径版本。
