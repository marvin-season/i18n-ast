# i18n AST

在 Next.js 页面里直接写原文，由 Babel 提取词条，在管理页编辑和发布译文。SQLite 保存草稿及发布版本。首页使用 react-i18next 渲染文案，默认在每次刷新时读取最新发布版本。

## 启动

使用 Node.js 22.18+ 的 22.x 或 24.11+，以及项目声明的 pnpm 版本。

```sh
pnpm install
pnpm i18n-setup
```

首页演示中英文切换，`/admin` 管理词条。服务默认监听 `127.0.0.1:3000`。程序首次创建 `data/i18n.sqlite` 时会导入 `catalog/seed.json` 中的词条和历史版本。已有数据库会保留其内容。需要迁入其他旧词库时，可用 `I18N_SEED` 指定旧 JSON，用 `I18N_DB` 指定新数据库的位置。

## 在源码中声明词条

```tsx
import { useTranslation } from "@/i18n";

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

提取器识别从项目入口导入的 `useTranslation` 所解构出的 `t`。支持普通字符串和无表达式的模板字符串，第二个参数为内联对象。动态值通过具名占位符传入。原文和 `meaning` 共同确定词条，文件位置只用于查看源码引用。移动调用或增减其他词条会保留原译文。改动原文后会创建待翻译词条，最后一处引用移除的旧词条会归档。

## 编辑和发布

1. 修改源码后运行 `pnpm i18n:sync`，把词条和引用位置同步到 SQLite。
2. 打开 `/admin`。保存词条时，服务端校验占位符并写入数据库。后台可以预先新增词条，也可以归档或删除没有源码引用的词条。
3. 点击「发布词库」，将草稿发布为数据库中的新版本。

## 开发与生产的词库版本

开发环境使用 `pnpm dev`。生产环境执行 `pnpm build` 后使用 `pnpm start`。两种环境默认都在刷新首页时读取 SQLite 中最新的已发布版本。保存草稿后首页继续使用上一个发布版本，缺少英文译文时显示中文原文。

`pnpm build` 会生成并打包 `src/i18n/generated/messages.json`。后台的保存和发布操作只写入 SQLite，默认模式下发布后刷新即可生效，无需重启服务或重新导出 JSON。

构建时可用 `I18N_REVISION=1 pnpm build` 固定首页使用的词库版本。之后发布的新版本会在使用该版本重新构建后生效。版本 0 仅使用源码原文。使用 `I18N_DB` 指定数据库路径时，后台和首页应使用同一个持久化 SQLite 文件，同步、构建和启动命令也应使用该路径。

## 切换语言与刷新首屏

首页的语言下拉框支持简体中文和英文，选择会保存到 `i18nextLng` Cookie。刷新首页时，服务端读取 Cookie 并直接渲染对应语言，浏览器也从同一种语言开始渲染。没有有效语言偏好时默认显示中文。

旧版保存在 `localStorage` 的选择会自动迁移到 Cookie。首次迁移英文偏好时，首页会在显示内容前自动重载一次，由服务端返回英文首屏。后续刷新直接使用 Cookie。

## 检查与构建

```sh
pnpm lint
pnpm test
pnpm build
pnpm start
```
