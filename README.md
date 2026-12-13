# i18n AST

`i18n-ast` 是基于 `react-i18next` 和 `i18next` 的多语言词条提取与管理工具。开发者在组件中直接写原文，运行同步命令后，工具会自动扫描源码中的 `t()` 和 `<Trans>`，提取词条并记录引用位置。团队可以在管理页编辑、校验和发布各语种译文。

[i18n-ast 接入指南](packages/i18n-ast/README.md) 包含安装、Skill、React 渲染、Next.js 配置和可选的服务端词库 API。

## 项目结构

- `packages/i18n-ast` 是独立发布的国际化包。运行 `pnpm lib:build` 可重新编译 SDK，`pnpm lib:pack` 会在该目录生成可供其他项目安装的 `.tgz` 文件。
- 根项目通过 `workspace:*` 使用公开入口。`src` 是 Next.js 示例应用，包含业务页面、管理界面和 API 路由。安装包不包含这些页面、路由或 `catalog` 演示数据。示例管理接口没有鉴权，仅供本地演示。
- `tests/sdk` 存放 SDK 公开接口测试和基准脚本。`tests` 下的其他文件验证示例集成、部署和 npm 安装包。启动示例无需复制测试文件。

工作区在安装依赖和执行 `pnpm dev`、`pnpm build`、`pnpm test` 前自动编译 SDK。第三方项目安装 npm 包后直接使用包内的编译产物，无需复制根项目的 `postinstall`、`predev`、`prebuild` 和 `pretest` 脚本。

## 发布前验证

运行 `pnpm test:package`。脚本用 `npm pack` 打包 SDK，在工作区外复制示例和必要配置，将 `workspace:*` 替换为本地 `.tgz`，再用 npm 独立安装依赖。临时项目不包含 SDK 源码、工作区编译钩子、本地数据库或预生成译文。

验收会重新扫描源码、导出资源、执行 Next.js 生产构建，并验证中英文服务端渲染、发布、重启、多实例读取与版本恢复。首次导出时空词库会提示缺少译文。命令结束后自动清理临时目录，不会发布到 npm。

下文介绍示例站的使用。另见 [设计与原理](DESIGN.md) 和 [开发迭代](ITERATION.md)。

## 启动

使用 Node.js 22.18+ 的 22.x 或 24.11+，以及项目声明的 pnpm 版本。

```sh
pnpm install
pnpm i18n-setup
```

首页演示多语种切换，`/admin` 管理词条。服务默认监听 `127.0.0.1:3000`。`pnpm i18n-setup` 先运行 `pnpm i18n:sync`，再启动开发服务。SQLite 从空库开始，同步脚本从源码提取原文和引用。首次同步后没有译文或发布记录，未翻译的内容显示原文。可用 `I18N_DB` 指定数据库路径，默认使用 `data/i18n.sqlite`。

## 在源码中声明词条

```tsx
import { useTranslation } from "@marvin-season/i18n-ast";

function Greeting({ name }: { name: string }) {
  const { t } = useTranslation();

  return (
    <section>
      <p>{t(`张三`)}</p>
      <p>{t("你好，{{name}}", { name })}</p>
      <p>{t("订单", { meaning: "导航菜单" })}</p>
    </section>
  );
}
```

提取器识别从 `@marvin-season/i18n-ast` 或 `@/i18n` 导入的 `useTranslation` 所解构出的 `t`，也支持 `const tr = useTranslation()` 后调用 `tr.t()`。支持普通字符串和无表达式的模板字符串，第二个参数为内联对象。动态值通过具名占位符传入。原文和 `meaning` 共同确定词条，文件位置只用于查看源码引用。移动调用或增减其他词条会保留原译文。改动原文后会创建待翻译词条，最后一处引用移除的旧词条会归档。

### 在一条文案里使用 JSX

```tsx
import { Trans } from "@marvin-season/i18n-ast";

function Greeting({ name }: { name: string }) {
  return (
    <Trans>
      你好，<strong>{name}</strong>！请查看
      <a href="/help">使用指南</a>。
    </Trans>
  );
}
```

`<Trans>` 把整段 JSX 提取为一条词条。这里的原文是 `你好，<0>{{name}}</0>！请查看<1>使用指南</1>。`。译文可以调整标签顺序和翻译标签内的文字，链接地址、样式和事件由源码提供。`{name}` 会自动提取为 `{{name}}`。如果唯一的内联标签只包裹一个在句中出现一次的变量，该标签会随变量一起渲染，沿用原有的具名占位符。`meaning` 可用于区分同文异义。

需要给表达式或独立 JSX 节点命名时，先赋值给相应变量，再在 `<Trans>` 里使用该变量。输入框的 `placeholder` 等字符串属性使用 `t()`。

## 同步、翻译和发布新增文案

1. 在组件里用 `t("新增文案")` 或 `<Trans>新增文案</Trans>` 声明中文原文。
2. 在项目根目录运行 `pnpm i18n:sync`，将原文和源码引用同步到 SQLite。新词条的各语种译文需要在后台填写。
3. 打开词库管理页 `/admin`，选择目标语种，搜索中文原文，或使用「待翻译」筛选。点击对应词条的「编辑」，填写该语种的译文，再点「保存词条」。译文须保留原文中的具名占位符和编号标签，顺序可以调整。
4. 点击「发布词库」，将草稿发布为新版本。默认配置下，刷新首页并切换到目标语种 即可看到译文，无需重启服务。

词库管理页也可以预先新增词条，或归档、删除没有源码引用的词条。

## 开发与生产的词库版本

开发环境使用 `pnpm dev`。生产环境执行 `pnpm build` 后使用 `pnpm start`。两种环境默认都在刷新首页时读取 SQLite 中最新的已发布版本。保存草稿后首页继续使用上一个发布版本，缺少译文时显示中文原文。

`pnpm build` 会生成并打包 `src/i18n/generated/messages.json`。后台的词条保存和发布操作只写入 SQLite，默认模式下发布后刷新即可生效，无需重启服务或重新导出 JSON。

构建时可用 `I18N_REVISION=1 pnpm build` 固定首页使用的词库版本。之后发布的新版本会在使用该版本重新构建后生效。版本 0 仅使用源码原文。使用 `I18N_DB` 指定数据库路径时，后台和首页应使用同一个持久化 SQLite 文件，同步、构建和启动命令也应使用该路径。

## 切换语言与刷新首屏

首页和管理页按 [catalog/locales.json](catalog/locales.json) 的顺序显示语种。保留原文语种 `zh`。在 `/admin` 点击「新增语种」，填写 `ko`、`한국어` 和可选的 `ko-KR` 后保存，即可在首页刷新后选择韩语。也可以直接在配置文件中加入相同的条目。

```json
{
  "zh": { "label": "简体中文", "formatLocale": "zh-CN" },
  "en": { "label": "English", "formatLocale": "en-US" },
  "ja": { "label": "日本語", "formatLocale": "ja-JP" },
  "ko": { "label": "한국어", "formatLocale": "ko-KR" }
}
```

省略 `formatLocale` 时日期和金额按语言代码格式化。后台新增语种会写入同一文件，部署时需保证所在目录可写且持久化，可用 `I18N_LOCALES` 指定路径。移除配置只隐藏语种，重新加入相同代码能继续使用已有译文。切换语言会写入 `i18nextLng` Cookie，无效偏好和缺译词条均回退到中文。

语种配置刷新即生效，译文须在管理页保存并发布。固定版本构建仍从文件读取语种列表，新语种的译文需要在发布后重新构建。

## 迭代功能

- `pnpm i18n:check` 只读报告新增、引用变化、归档和提取错误，存在差异时以非零状态退出。运行 `pnpm i18n:sync` 后再次检查。
- 管理页按语种、筛选和页码请求数据。待译词条可选用相似原文的草稿，确认保存时校验占位符。遇到并发修改可保留输入重试，原目标已删除时可复制本地草稿。
- 发布预览可展开各语种的差异与缺译，覆盖率仅统计有引用的活跃词条。版本历史可将历史快照追加为新版本，保留当前草稿。下一次发布仍以草稿为准。
- 英文首页使用 `/en`，中文默认地址为 `/`，其他语种沿用 Cookie。部署可用 `I18N_ORIGIN` 指定规范站点地址。
- 数量参数须为数字并命名为 `count`。原文 `共 {{count}} 件商品` 的俄语译文可按下列格式填写。每个分支须保留占位符和编号标签，未提供的类别使用 other。

```text
@plural
one {{count}} товар
few {{count}} товара
many {{count}} товаров
other {{count}} товара
```

## 持久化与验收

将 `I18N_DATA_DIR` 指向同一个可写的持久化目录，存放 i18n.sqlite 和 locales.json。首次缺少配置时从 catalog/locales.json 初始化。已有部署迁移前须备份并迁入两份数据，显式的 `I18N_DB`、`I18N_LOCALES` 分别优先。多进程需共用支持 SQLite 文件锁和原子重命名的存储。构建后用 `pnpm test:deployment` 在独立临时目录验证首屏、发布、重启、双进程和恢复，测试会先同步源码并发布测试译文，构建时请勿固定发布版本。

`pnpm i18n:benchmark` 使用 2,000 条词条、单目标语种、每页 20 条，预热后取 15 次本机查询中位数。1 版时全量数据约 615 KB，分页约 7.5 KB、3.29 ms。发布历史从 1 版增至 100 版，最新快照读取从 1.42 ms 到 1.33 ms，分页为 3.29 ms。体积为未压缩 JSON，耗时不含网络和渲染。

## 检查与构建

```sh
pnpm lint
pnpm test
pnpm build
pnpm start
```
