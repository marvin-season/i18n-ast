# i18n AST

在 React 组件里直接写原文。Babel 扫描显式的翻译调用，词库管理页维护译文，Vite 打包时生成供 i18next 使用的各语言 JSON。

## 开始使用

使用 Node.js 22.18+ 的 22.x 或 24.11+，以及项目声明的 pnpm 版本。

```sh
pnpm install
pnpm i18n-setup
```

`pnpm i18n-setup` 会同步源码词条并启动 Vite。首页演示中英文切换，`/admin.html` 是词库管理页。仓库自带一份已发布的中英文示例词库。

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

1. 修改源码后运行 `pnpm i18n:sync`，将词条和引用同步到 `catalog/messages.json`。
2. 打开 `/admin.html`，选择项目中的 `catalog/messages.json`。支持本地写入的浏览器可以直接通过「打开词库」保存。也可以用「导入 JSON」编辑，再下载词库并替换项目文件。
3. 「保存词条」保存草稿并校验占位符。「发布词库」生成一个新版本。清空英文译文并发布后，页面会回退到中文。后台可以预建词条，也可以归档或删除已经没有源码引用的词条。
4. `pnpm build` 默认读取最新已发布版本，生成 `dist/locales/zh.json` 和 `dist/locales/en.json`。`I18N_REVISION=1 pnpm build` 使用指定版本，版本 0 代表仅使用源码原文。构建会报告缺译位置，公开页面通过 react-i18next 读取产物。

词库是本地文件，项目可通过 Git 同步该文件。在另一个进程同步词条后，管理页可重新打开文件以加载最新内容。同步和构建默认读取项目词库，也可用 `I18N_CATALOG` 指定备用文件路径。

```sh
pnpm lint
pnpm test
pnpm build
pnpm preview
```
