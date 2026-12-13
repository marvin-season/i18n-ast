# i18n-ast

基于 react-i18next 和 i18next 的原文翻译 SDK。用本包的 `t()`、`<Trans>`、`msg()` 或 JSON 的 `$msg` 标注文案，CLI 扫描引用并生成词条 ID。译文由人工编辑，发布后才对页面生效。

[接入自己的项目](packages/i18n-ast/README.md) · [实现与数据流](DESIGN.md) · [回归与发布验收](ITERATION.md)

## GitHub Pages 静态示例

[官网](https://marvin-season.github.io/i18n-ast/) · [在线演示](https://marvin-season.github.io/i18n-ast/?page=/zh) · [免登录词库管理](https://marvin-season.github.io/i18n-ast/?page=/admin)

推送到 `master` 后，GitHub Actions 自动运行测试、构建静态站点并部署到 Pages。也可以在 Actions 中手动运行 GitHub Pages 工作流。

安装依赖后，在项目根目录选择构建适配器。默认的 `pnpm build` 使用 Next.js 和 SQLite。`idb` 使用 Vite 生成纯静态站点，无需部署 API。

```sh
I18N_ADAPTER=idb pnpm build
pnpm exec vite preview --outDir out
```

将 `out/` 目录的内容作为 GitHub Pages 发布产物。使用相对资源路径和 `?page=/admin` 等查询参数，支持仓库子目录和刷新。配置仅作用于示例构建，`pnpm dev` 和 CLI 仍使用 SQLite。

构建会扫描源码并读取 `catalog/locales.json`，不包含 SQLite 中的译文。首次访问从原文开始，更新站点时按词条 ID 合并引用并保留本地编辑。每位访客的译文、添加的语种和版本历史只保存在当前浏览器的 IndexedDB 中。发布后重新进入演示页即可查看。清除站点数据会丢失本地词库。

## 运行示例

使用 Node.js 22.18+ 的 22.x 或 24.11+，以及仓库指定的 pnpm 10.11.0。

```sh
pnpm install
pnpm i18n-setup
```

安装时编译 SDK。第二条命令先同步源码到 SQLite，再导出资源并启动 Next.js。后续可直接执行 `pnpm dev`。默认访问 [中文首页](http://127.0.0.1:3000/zh)。

| 页面 | 示例地址 | 可以验证的内容 |
| --- | --- | --- |
| 首页 | `/zh`、`/en` | 富文本、变量、语义区分、JSON 订单状态 |
| 购物车 | `/en/examples/cart` | 商品、数量和货币格式 |
| 会议 | `/zh/examples/meeting` | 日期和时区 |
| 词库 | `/admin` | 新增语种、编辑、发布、恢复版本 |

首段路径决定示例页语言。下拉框替换这一段并重新加载页面，保留查询参数和锚点。导航链接沿用当前语种。直接访问 `/`、`/examples/cart`、`/examples/meeting` 会临时跳转到对应的中文地址。未知语种返回 404。管理页和 `/api/catalog` 不带语种前缀，示例未配置鉴权。

## 发布第一条译文

1. 打开 `/admin`，选择 English，搜索“已发货”。引用应指向 [订单数据](src/orders.json)。
2. 保存译文 `Shipped`，确认发布预览，再发布。刷新 `/en` 查看订单表。`/zh` 仍显示原文。
3. 修改源码后执行 `pnpm i18n:sync`，再用 `pnpm i18n:check` 核对引用。缺少译文时页面回退到原文。同步不会生成译文。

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
