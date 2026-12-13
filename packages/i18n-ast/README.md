# @marvin-season/i18n-ast

在 React 中写原文，扫描源码生成词条，按发布版本提供译文。运行时基于 react-i18next 和 i18next。使用本包的 Hook 和组件，提取器按导入绑定识别调用，直接从 react-i18next 导入的同名函数不会被提取。

## 安装

React 18+。CLI 和 Node 接口需要 Node 22.18+ 的 22.x 或 24.11+。Next.js 集成可选，支持 Next.js 16+。

```sh
pnpm add @marvin-season/i18n-ast
```

使用 Codex 时可选运行 `pnpm exec i18n-ast install-skill`，在项目中安装 `.agents/skills/i18n-ast-setup/SKILL.md`。该命令不生成路由和页面。遇到无法识别的已有版本会拒绝覆盖。

## 先写组件

```tsx
"use client";

import { msg, Trans, useTranslation } from "@marvin-season/i18n-ast";

const menus = [{ label: msg("订单", { meaning: "导航菜单" }) }];

export function Cart({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <section>
      {menus.map((item) => <h2 key={item.label.$msg}>{t(item.label)}</h2>)}
      <p>{t("共 {{count}} 件商品", { count })}</p>
      <Trans>仍有 <strong>{count}</strong> 件商品</Trans>
    </section>
  );
}
```

- `t()` 接受静态原文和内联选项。使用 `meaning` 区分同文异义。普通动态字符串无法提取。
- `msg()` 可用于组件外的常量。JSON 文件用 `{ "label": { "$msg": "订单", "meaning": "导航菜单" } }`。在组件里用 `t(item.label)`，插值参数也在此时传入。声明和消费文件都放入扫描目录，优先使用直接相对导入或指向该目录的 `@/`。复杂的动态访问可能无法静态解析。
- 带变量的 Trans 需要 JSX 转换。译文须保留具名占位符及成对的编号标签。复数使用 count 和以 `@plural` 开头的多行译文，例如 `@plural\none {{count}} item\nother {{count}} items`，编辑时将 \n 换为换行。

## 静态 JSON 流程

在项目根目录执行。没有配置时扫描 src 下的 JS、TS、JSX、TSX 和带标记的 JSON。

```sh
pnpm exec i18n-ast scan
# 编辑 catalog.json 中的 translations，例如 {"en":"{{count}} items"}
pnpm exec i18n-ast check
pnpm exec i18n-ast publish
pnpm exec i18n-ast export --out src/messages.json
```

scan 合并引用，check 检查同步状态，publish 保存变化的快照，export 生成运行时资源。用 `--src` 和 `--catalog` 改目录及词库文件。导出时可加 `--locales locales.json` 指定语种，`--revision 0` 只导出原文，正整数选择历史版本。

```tsx
import { TranslationProvider } from "@marvin-season/i18n-ast";
import resources from "./messages.json";
import { Cart } from "./Cart";

export default function App() {
  return (
    <TranslationProvider initialLocale="en" messages={resources.messages}>
      <Cart count={2} />
    </TranslationProvider>
  );
}
```

## 统一配置

CLI 自动加载项目根目录 `i18n.config.ts` 的默认导出。下面的 Next.js 项目选择 SQLite。继续使用文件词库时省略 sqlite 和 dataDir。

```ts
import type { I18nConfig } from "@marvin-season/i18n-ast/next";

export default {
  sourceLocale: "zh",
  locales: {
    zh: { label: "中文", formatLocale: "zh-CN" },
    en: { label: "English", formatLocale: "en-US" },
  },
  i18next: {
    lng: "en",
    fallbackLng: "zh",
    react: { useSuspense: false },
  },
  sqlite: true,
  dataDir: "data",
  src: "src",
  out: "src/messages.json",
} satisfies I18nConfig;
```

原文目前固定为 zh。预设须包含 zh 和 i18next.lng 指定的语言。显式 CLI 参数可以覆盖 src 和 out。SQLite 模式会同步预设到 locales.json，使用 locales.json.managed 记录上次预设的代码，保留后台新增的其他语种。

将配置的 `i18next` 字段传给 TranslationProvider 的同名属性。它使用原生 InitOptions。initialLocale 和 fallbackLocale 分别优先于 lng 和 fallbackLng。未指定 supportedLngs 时按合并后的资源推导。后台译文按 messageId 合并到默认命名空间，覆盖同 ID 资源。SDK 的 t 使用生成的 ID 查询，不直接按原文键查询。

## Next.js 路径语种

在 next.config.ts 包裹已有配置，注册 Turbopack 和 Webpack 的 JSX 转换。

```ts
import { withI18n } from "@marvin-season/i18n-ast/next";
import i18n from "./i18n.config";

export default withI18n({}, i18n);
```

路由由宿主创建。下面的页面示意放在 src/app/[locale]/page.tsx，Cart 是上面的客户端组件。布局也要使用路径参数设置 html lang。

```tsx
import { notFound } from "next/navigation";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import { getTranslations } from "@marvin-season/i18n-ast/server";
import i18n from "../../../i18n.config";
import { Cart } from "../../Cart";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { locales, messages } = getTranslations();
  if (!Object.hasOwn(locales, locale)) notFound();
  return (
    <TranslationProvider initialLocale={locale} messages={messages} i18next={i18n.i18next}>
      <Cart count={2} />
    </TranslationProvider>
  );
}
```

路径切换时替换首段并保留子路径，导航链接使用相同前缀。根路径可重定向到预设语言。仅调用 changeLanguage 不会更新 URL。若配置含函数，在客户端包装组件中导入配置，避免跨服务端边界传函数。

## 其他构建工具

Webpack 可在 JSX 编译前使用 `{ test: /\.[jt]sx$/, exclude: /node_modules/, enforce: "pre", loader: require.resolve("@marvin-season/i18n-ast/loader") }`。Vite 可以在 plugins 中加入以下前置转换。

```js
import { transformTrans } from "@marvin-season/i18n-ast/extract";

export default {
  plugins: [{
    name: "i18n-ast",
    enforce: "pre",
    transform(code, id) {
      if (/\.[jt]sx$/.test(id) && !id.includes("node_modules"))
        return transformTrans(code, id);
    },
  }],
};
```

## 在线词库

未使用项目配置时，为 scan、check、publish、export 添加 `--sqlite`。首次扫描同步原文和引用。数据库默认位于 data/i18n.sqlite，语种优先读取已有 catalog/locales.json，否则初始化 data/locales.json。指定 I18N_DATA_DIR 后在该目录存放数据，I18N_DB 和 I18N_LOCALES 可分别覆盖路径。CLI 和应用进程应使用相同路径。

从 `@marvin-season/i18n-ast/server` 使用以下 Node 接口。

| 接口 | 用途 |
| --- | --- |
| getTranslations() | 获取 locales、messages 和 revision。默认使用最近发布的快照。传入固定版本的导出资源可锁定版本 |
| catalogPage(params) | 分页读取草稿、引用和 editVersion，参数为 URLSearchParams |
| executeCatalogAction(command, editVersion) | 添加语种、保存、归档、恢复、删除、发布或重新发布历史版本 |
| candidates(id, locale)、previewPublication(version) | 查询候选译文、预览发布差异 |
| catalogHandlers.GET / POST | 处理标准 Request 并返回 Response。GET 支持 locale、q、filter、page、size、preview、target、candidates。POST 传入 `{ command, editVersion }` |

发生编辑冲突后刷新数据再确认操作。宿主提供管理 UI、路由和访问控制。`/admin` 子入口导出类型及预览工具，`/core` 提供 messageId、msg 和 validateTranslation。工具层可使用 `/catalog`、`/extract` 和 `/resources`。
