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
2. 编辑 JSON 中的 translations，或在管理页编辑后导出 JSON 并替换项目中的 `catalog.json`。页面修改只保留到离开或刷新。导出文件包含整个词库。
3. 运行 `pnpm i18n:check` 检查引用。语种列表由 [catalog/locales.json](catalog/locales.json) 定义。新增目标语种时修改配置、补充译文并重新构建，未翻译的文案回退到原文。

## 静态部署

`pnpm build` 生成 out，`pnpm start` 预览本地构建。GitHub 仓库的 Settings → Pages → Source 选择 GitHub Actions。[工作流](.github/workflows/pages.yml) 在推送到 master 或手动运行时检查词库、执行 lint 和测试，再按 Pages 提供的基础路径构建并部署。可用 `PAGES_BASE_PATH=/i18n-ast pnpm build` 生成项目子路径版本。
