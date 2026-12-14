# i18n-ast

基于 react-i18next 和 i18next 的原文翻译 SDK。用本包的 `t()`、`<Trans>`、`msg()` 或 JSON 的 `$msg` 标注文案，CLI 扫描引用并生成词条 ID。译文由人工编辑，发布后才对页面生效。

[接入自己的项目](packages/i18n-ast/README.md) · [实现与数据流](DESIGN.md) · [回归与发布验收](ITERATION.md)

## GitHub Pages 静态示例

[官网](https://marvin-season.github.io/i18n-ast/zh) · [在线词库](https://marvin-season.github.io/i18n-ast/zh/admin) · [购物车](https://marvin-season.github.io/i18n-ast/en/examples/cart) · [会议时间](https://marvin-season.github.io/i18n-ast/zh/examples/meeting)

推送到 `master` 后，GitHub Actions 自动运行测试、构建静态站点并部署到 Pages。也可以在 Actions 中手动运行 GitHub Pages 工作流。

```sh
pnpm build
pnpm start
```

`pnpm build` 用 Next.js 静态导出生成 `out/`。GitHub Actions 用 `configure-pages` 读取站点 base path，写入 `PAGES_BASE_PATH` 后构建并发布 `out/`。本仓库对应 `/i18n-ast`，本地预览不带这个前缀。页面使用真实路径。旧地址 `?page=/admin` 和 `#catalog` 会跳到 `/zh/admin`。

静态构建使用扫描结果、`catalog/locales.json` 和示例内置译文。初始词库为 v0，页面优先显示已有的内置译文，其余文案显示中文原文。访客新增的语种、译文草稿和发布历史保存在当前浏览器的 IndexedDB 中。发布后，当前页面会读取新版本，其他示例页在下次打开或刷新时读取。更新站点时按词条 ID 合并引用并保留本地编辑。清除站点数据会丢失本地词库。

## 运行示例

使用 Node.js 22.18+ 的 22.x 或 24.11+，以及仓库指定的 pnpm 10.11.0。

```sh
pnpm install
pnpm i18n-setup
```

安装时编译 SDK。第二条命令启动 Next.js，访问 [中文首页](http://127.0.0.1:3000/zh)。后续可执行 `pnpm dev`。

| 页面     | 示例地址               | 可以验证的内容                                   |
| -------- | ---------------------- | ------------------------------------------------ |
| 首页     | `/zh`、`/en`           | 产品介绍、代码示例、多语言切换                   |
| 购物车   | `/en/examples/cart`    | 商品、数量和货币格式                             |
| 会议     | `/zh/examples/meeting` | 日期和时区                                       |
| 词库管理 | `/zh/admin`            | 搜索、筛选、分页、新增语种、编辑、发布、恢复版本 |

路径首段决定页面语言。首页通过下拉框或语言名称切换语言，并同步更新地址。点击「词库管理」进入管理页。购物车和会议页切换语言时保留当前子路径。未知语种会回到中文首页。`?page=/admin` 会跳到 `/zh/admin`。词库读写都在浏览器里完成。静态导出预渲染 `catalog/locales.json` 里的语种；开发服务和静态站点的 404 页会按地址打开词库里新增的语种。新增文案后刷新页面，开发服务会重新扫描源码。

## 发布第一条译文

1. 在首页点击“词库管理”，将目标语种选为 English，然后打开“自动提取词条”的编辑表单。
2. 填入 `Extract strings`，点击“保存词条”保存草稿。点击“发布词库”，核对各语种的变更后确认发布。返回英文首页查看新译文，中文首页继续显示原文。
3. 在管理页可搜索购物车、会议等页面的文案。修改本地源码后刷新页面，扫描结果才会更新。

## 存储

本站使用 [IndexedDB](src/lib/catalog.ts)。文件词库和宿主自己的 `CatalogAdapter` 属于 SDK，见 [存储接口说明](packages/i18n-ast/README.md#在线词库)。CLI 读不到浏览器里的 IndexedDB。`pnpm i18n:sync` 和 `pnpm i18n:check` 走独立的 catalog.json 文件流程。

## 仓库与本地联调

- [packages/i18n-ast](packages/i18n-ast) 是发布包。根目录 [src](src) 通过 `workspace:*` 和公开入口使用它，包含页面、管理 UI 和 IndexedDB 静态站入口。
- `pnpm lib:build` 重新编译 SDK。相邻项目可将依赖设置为 `file:../i18n-ast/packages/i18n-ast`，每次重编后在使用方执行 `pnpm install` 并重启开发服务。
- `pnpm lib:pack` 在包目录生成安装包。`pnpm test:package` 在工作区外安装临时 tarball 并验证示例，不会发布到 npm。
