# i18n-ast

基于 react-i18next 和 i18next 的原文翻译 SDK。用本包的 `t()`、`<Trans>`、`msg()` 或 JSON 的 `$msg` 标注文案，CLI 扫描引用并生成词条 ID。译文由人工编辑，发布后才对页面生效。

[接入自己的项目](packages/i18n-ast/README.md) · [实现与数据流](DESIGN.md) · [回归与发布验收](ITERATION.md)

## GitHub Pages 静态示例

[官网](https://marvin-season.github.io/i18n-ast/) · [翻译工作台](https://marvin-season.github.io/i18n-ast/?page=/zh#catalog)

推送到 `master` 后，GitHub Actions 自动运行测试、构建静态站点并部署到 Pages。也可以在 Actions 中手动运行 GitHub Pages 工作流。

安装依赖后，在项目根目录选择构建适配器。默认的 `pnpm build` 使用 Next.js 和 SQLite。`idb` 使用 Vite 生成纯静态站点，无需部署 API。

```sh
I18N_ADAPTER=idb pnpm build
pnpm exec vite preview --outDir out
```

将 `out/` 目录的内容作为 GitHub Pages 发布产物。使用相对资源路径和 `?page=/en` 等查询参数，支持仓库子目录和刷新。配置仅作用于示例构建，`pnpm dev` 和 CLI 仍使用 SQLite。

构建会扫描源码并读取 `catalog/locales.json`。首次访问使用内置文案，更新站点时按词条 ID 合并引用并保留本地编辑。每位访客的草稿、新增语种和发布历史保存在当前浏览器的 IndexedDB 中。发布后当前页面立即读取新版本。清除站点数据会移除本地编辑。

## 运行示例

使用 Node.js 22.18+ 的 22.x 或 24.11+，以及仓库指定的 pnpm 10.11.0。

```sh
pnpm install
pnpm i18n-setup
```

安装时编译 SDK。第二条命令先同步源码到 SQLite，再导出资源并启动 Next.js。后续可直接执行 `pnpm dev`。默认访问 [中文首页](http://127.0.0.1:3000/zh)。

打开首页即可切换语言、查看标题的源码和渲染结果。翻译工作台位于同一页的 `#catalog`，支持编辑、新增语种、发布和恢复历史版本。

Next.js 根据地址首段渲染语言，`/` 跳转到 `/zh`，`/admin` 跳转到 `/zh#catalog`。未登记的语种返回 404。API 入口是 `/api/catalog`，示例未配置鉴权。

## 发布第一条译文

1. 在首页工作台选择 English，编辑“用原文写 React”，保存草稿。
2. 选择“发布词库”，查看发布差异并确认。打开 English 页面，核对首页标题和右侧渲染结果。
3. 修改 JSX 后执行 `pnpm i18n:sync`，再用 `pnpm i18n:check` 核对引用。同步不会生成译文，缺译时使用官网内置文案或原文。

## 存储与部署

根应用使用 SQLite 和 [语种文件](catalog/locales.json)。该示例通过 CLI 参数选择 SQLite，未使用第三方指南中的可选项目配置。后台添加语种会更新生效中的语种文件。首次使用的数据库没有历史译文。

| 设置 | 用途 |
| --- | --- |
| `I18N_DATA_DIR` | 指定持久目录，保存 i18n.sqlite 和 locales.json。首次缺少语种文件时从仓库配置初始化 |
| `I18N_DB`、`I18N_LOCALES` | 分别覆盖数据库和语种文件路径。默认数据库为 data/i18n.sqlite |
| `I18N_REVISION` | 构建时指定发布版本，0 表示只用原文。未设置时页面读取最新发布版本 |
| `I18N_ORIGIN` | 首页 canonical 和 hreflang 的站点来源，如 https://example.org |

同步、构建和运行应使用同一套数据路径。备份数据库和语种文件，多个实例需共享支持 SQLite 文件锁的可写存储。执行 `pnpm build` 后用 `pnpm start` 启动。开发和构建都会自动导出 `src/i18n/generated/messages.json`，也可单独运行 `pnpm i18n:export`。请勿手工修改生成文件。

## 仓库与本地联调

- [packages/i18n-ast](packages/i18n-ast) 是发布包。根目录 [src](src) 通过 `workspace:*` 和公开入口使用它，包含示例页面、管理 UI 和 API 路由。
- `pnpm lib:build` 重新编译 SDK。相邻项目可将依赖设置为 `file:../i18n-ast/packages/i18n-ast`，每次重编后在使用方执行 `pnpm install` 并重启开发服务。
- `pnpm lib:pack` 在包目录生成安装包。`pnpm test:package` 在工作区外安装临时 tarball 并验证示例，不会发布到 npm。
