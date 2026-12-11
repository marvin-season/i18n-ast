# i18n AST

在 Next.js 页面里直接写原文。Babel 提取词条，词库管理页在本地 SQLite 中维护译文，构建程序导出 JSON 并注入 react-i18next。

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
3. 「发布词库」在数据库内生成新版本。刷新首页即可加载最新发布的译文，无需重启或重新导出。未发布的草稿只在后台可见，缺少英文译文时页面显示中文原文。
4. `pnpm build` 将词库导出为 `src/i18n/generated/messages.json` 并打包。运行 `I18N_REVISION=1 pnpm build` 可让首页始终使用打包时固定的版本，版本 0 仅使用源码原文。

SQLite 与生成的 JSON 都是本地文件。使用 `I18N_DB` 指定其他数据库路径时，启动、同步和构建命令应使用同一路径。

```sh
pnpm lint
pnpm test
pnpm build
pnpm start
```
