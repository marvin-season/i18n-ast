# i18n-ast

基于 react-i18next 和 i18next 的原文翻译 SDK。用本包的 `t()`、`<Trans>`、`msg()` 或 JSON 的 `$msg` 标注文案，CLI 扫描引用并生成词条 ID。译文由人工编辑，发布后才对页面生效。

[接入自己的项目](packages/i18n-ast/README.md) · [实现与数据流](DESIGN.md) · [回归与发布验收](ITERATION.md)

## GitHub Pages 静态示例

[官网](https://marvin-season.github.io/i18n-ast/) · [在线词库](https://marvin-season.github.io/i18n-ast/?page=/zh/admin) · [购物车](https://marvin-season.github.io/i18n-ast/?page=/en/examples/cart) · [会议时间](https://marvin-season.github.io/i18n-ast/?page=/zh/examples/meeting)

推送到 `master` 后，GitHub Actions 自动运行测试、构建静态站点并部署到 Pages。也可以在 Actions 中手动运行 GitHub Pages 工作流。

安装依赖后，在项目根目录选择构建适配器。未配置存储时，`pnpm build` 默认使用 IndexedDB 和 Vite，生成无需部署 API 的静态站点。

```sh
I18N_ADAPTER=idb pnpm build
pnpm exec vite preview --outDir out
```

将 `out/` 目录的内容作为 GitHub Pages 发布产物。站点使用相对资源路径和 `?page=` 查询参数，支持从仓库子目录直接访问或刷新。旧地址 `?page=/admin` 和 `#catalog` 会跳到 `?page=/zh/admin`。`I18N_ADAPTER=idb` 可强制使用浏览器存储。

静态构建使用扫描结果、`catalog/locales.json` 和示例内置译文。初始词库为 v0，页面优先显示已有的内置译文，其余文案显示中文原文。访客新增的语种、译文草稿和发布历史保存在当前浏览器的 IndexedDB 中。发布后，当前页面会读取新版本，其他示例页在下次打开或刷新时读取。更新站点时按词条 ID 合并引用并保留本地编辑。清除站点数据会丢失本地词库。

## 运行示例

使用 Node.js 22.18+ 的 22.x 或 24.11+，以及仓库指定的 pnpm 10.11.0。

```sh
pnpm install
pnpm i18n-setup
```

安装时编译 SDK。未配置适配器时，第二条命令启动 Vite，访问 [中文首页](http://127.0.0.1:3000/?page=/zh)。配置了自定义存储后，该命令同步源码、导出资源并启动 Next.js。后续可执行 `pnpm dev`。下表为 Next.js 路径，静态模式在路径前加 `?page=`。

| 页面     | 示例地址               | 可以验证的内容                                         |
| -------- | ---------------------- | ------------------------------------------------------ |
| 首页     | `/zh`、`/en`           | 产品介绍、代码示例、多语言切换                         |
| 购物车   | `/en/examples/cart`    | 商品、数量和货币格式                                   |
| 会议     | `/zh/examples/meeting` | 日期和时区                                             |
| 词库管理 | `/zh/admin`            | 搜索、筛选、分页、新增语种、编辑、发布、恢复版本       |

首段路径决定本地示例页语言。首页通过下拉框或语言名称切换语言，并同步更新地址。点击「词库管理」或「打开词库」进入管理页。购物车和会议页切换语言时保留当前子路径。直接访问 `/`、`/examples/cart`、`/examples/meeting` 会临时跳转到对应的中文地址，未知语种返回 404。静态站的 `?page=/admin` 会跳到 `?page=/zh/admin`。本地示例开放 `/api/catalog` 供管理页读写。

## 发布第一条译文

1. 在首页点击“词库管理”，将目标语种选为 English，然后打开“自动提取词条”的编辑表单。
2. 填入 `Extract strings`，点击“保存词条”保存草稿。点击“发布词库”，核对各语种的变更后确认发布。返回英文首页查看新译文，中文首页继续显示原文。
3. 在管理页可搜索购物车、会议等页面的文案。修改本地源码后，静态模式重启开发服务，Next.js 模式运行 `pnpm i18n:sync` 同步引用，再用 `pnpm i18n:check` 检查词库是否与源码一致。

## 存储与部署

无配置时示例使用 [IndexedDB](src/static/catalog.ts)。要使用 Next.js，在根目录提供带 `adapter` 的 `i18n.config.ts`，见 [存储接口说明](packages/i18n-ast/README.md#在线词库)。也可用 `I18N_CONFIG` 指定配置路径。示例自动选择 custom 模式。使用方自行选择数据库和驱动。

- `pnpm build` 和 `pnpm start` 使用同一模式和配置。Next.js 开发与构建自动导出 `src/i18n/generated/messages.json`。可用 `I18N_REVISION` 固定导出的发布版本，0 表示只导出原文。用 `I18N_ORIGIN` 设置首页 canonical 和 hreflang 的站点来源。
- CLI 无法读取浏览器的 IndexedDB。无适配器时 `pnpm i18n:sync`、`pnpm i18n:check`、`pnpm i18n:export` 使用独立的 catalog.json 文件流程。

## 仓库与本地联调

- [packages/i18n-ast](packages/i18n-ast) 是发布包。根目录 [src](src) 通过 `workspace:*` 和公开入口使用它，包含共享页面、管理 UI、Next.js 路由和静态站入口。
- `pnpm lib:build` 重新编译 SDK。相邻项目可将依赖设置为 `file:../i18n-ast/packages/i18n-ast`，每次重编后在使用方执行 `pnpm install` 并重启开发服务。
- `pnpm lib:pack` 在包目录生成安装包。`pnpm test:package` 在工作区外安装临时 tarball 并验证示例，不会发布到 npm。
