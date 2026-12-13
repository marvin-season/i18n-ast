# @marvin-season/i18n-ast

`i18n-ast` 基于 `react-i18next` 和 `i18next`，提供自动提取词条和管理多语言译文的能力。使用本包导出的 `useTranslation` 和 `Trans` 在组件中写原文，运行 `i18n-ast scan` 即可自动提取词条、记录引用位置并同步到词库。运行时沿用 `i18next` 的原生配置处理语言回退、插值和复数。

支持 React 18+。CLI 和可选的服务端入口使用 Node 22.18+ 的 22.x 或 24.11+。无需安装 Next.js、部署示例站或复制管理页面。

## 安装与自动接入

在目标项目中运行以下命令。

```sh
pnpm add @marvin-season/i18n-ast
pnpm exec i18n-ast install-skill
```

第二条命令可选，将 Skill 安装到当前项目的 `.agents/skills/i18n-ast-setup`。升级依赖后再次运行该命令，可更新未修改的 0.1.0 版 Skill。遇到本地修改会停止并保留原文件。在该项目的新 Codex 会话中输入 `$i18n-ast-setup 接入国际化`，有在线管理需求时补充“使用 SQLite”。安装命令本身不会修改业务文件或创建路由。

## 项目配置

在使用方根目录创建 `i18n.config.ts`。CLI 自动读取默认导出。Next.js 在 `next.config.ts` 中使用 `import i18n from "./i18n.config"`，再调用 `withI18n(nextConfig, i18n)`。

```ts
import type { I18nConfig } from "@marvin-season/i18n-ast/next";

export default {
  sourceLocale: "zh",
  i18next: {
    lng: "en",
    fallbackLng: "zh",
    react: { useSuspense: false },
  },
  locales: { zh: { label: "中文" }, en: { label: "English" } },
  sqlite: true,
  dataDir: "data",
  src: "src",
  out: "data/messages.json",
} satisfies I18nConfig;
```

在客户端组件导入配置，将 `i18next={i18n.i18next}` 传给 `TranslationProvider`。该字段使用原生 `InitOptions`。显式传入的 `initialLocale`、`fallbackLocale` 分别优先于 `lng`、`fallbackLng`。后台词条按 ID 合并到默认命名空间，同名时以后台译文为准。省略 `supportedLngs` 时自动使用合并后的资源语言，便于后台动态新增语种。

原文目前固定为 `zh`，默认访问语言由应用读取 `i18next.lng` 决定。二者都须列入 `locales`。语种可选填 `formatLocale`。配置生效后可直接运行 `i18n-ast scan` 和 `i18n-ast export`。SQLite 模式下，Next.js 加载配置和 CLI 执行时会同步预设，保留后台新增的其他语种。`locales.json.managed` 记录上次预设的语言代码。部署环境可用 `I18N_DATA_DIR` 覆盖数据目录。

## 配置文件中的文案

在扫描目录内用 `msg()` 声明常量，组件渲染时再按当前语言翻译。

```ts
import { msg } from "@marvin-season/i18n-ast";

export const menus = [
  { label: msg("首页"), path: "/" },
  { label: msg("订单", { meaning: "菜单" }), path: "/orders" },
];
```

JSON 配置使用同样的声明结构，普通字符串不会被提取。

```json
[{ "label": { "$msg": "订单", "meaning": "菜单" }, "path": "/orders" }]
```

在组件中导入其中一份配置，用 `menus.map(item => t(item.label))` 获取译文。插值在渲染时传入，例如 `const greeting = msg("你好，{{name}}")` 配合 `t(greeting, { name })`。词库记录声明位置，相同原文和语义共用一个 ID。扫描支持相对路径和指向扫描目录的 `@/` 直接导入，无法静态追踪的动态表达式会报告错误。

## 提取与发布

```sh
pnpm exec i18n-ast scan --src client --catalog catalog.json
# 编辑 catalog.json 中每个词条的 translations，例如 {"en":"{{count}} items"}
pnpm exec i18n-ast check --src client
pnpm exec i18n-ast publish --src client
pnpm exec i18n-ast export --src client --revision 1 --out public/messages.json
```

默认词库为 catalog.json。scan 合并引用、保留草稿，check 只读，publish 追加有变化的快照。export 默认使用最新发布版本，传入 `--revision 0` 仅导出原文。`--locales locales.json` 可指定形如 `{"zh":{"label":"中文"},"en":{"label":"English"}}` 的菜单配置，包含缺译语种。原文语种为 zh。

## 渲染

```tsx
import { TranslationProvider, Trans, useTranslation } from "@marvin-season/i18n-ast";
import resources from "./public/messages.json";

function Cart({ count }: { count: number }) {
  const { t, changeLanguage } = useTranslation();
  return (
    <button
      onClick={() => void changeLanguage("en")}
      title={t("共 {{count}} 件商品", { count })}
    >
      <Trans>共 {count} 件商品</Trans>
    </button>
  );
}

export default function App() {
  return (
    <TranslationProvider
      initialLocale="zh"
      fallbackLocale="zh"
      messages={resources.messages}
    >
      <Cart count={2} />
    </TranslationProvider>
  );
}
```

宿主通过 `onLanguageChange` 持久化偏好。带变量的 Trans 须在 JSX 编译前执行转换。Webpack 配置 `{ test: /\.[jt]sx$/, exclude: /node_modules/, enforce: "pre", loader: require.resolve("@marvin-season/i18n-ast/loader") }`，Vite 可使用以下插件。

```js
import { transformTrans } from "@marvin-season/i18n-ast/extract";

export default {
  plugins: [
    {
      name: "i18n-ast",
      enforce: "pre",
      transform(code, id) {
        if (/\.[jt]sx$/.test(id) && !id.includes("node_modules"))
          return transformTrans(code, id);
      },
    },
  ],
};
```

浏览器可使用 `@marvin-season/i18n-ast/core` 的 messageId 和 validateTranslation。Node 工具可使用 `@marvin-season/i18n-ast/catalog`、`@marvin-season/i18n-ast/extract` 和 `@marvin-season/i18n-ast/resources`。

## Next.js 16

在 next.config.ts 中用 `withI18n` 包裹已有配置，自动注册 Turbopack 和 Webpack 的 Trans 转换。使用 Hook 的组件须为客户端组件。

```ts
import { withI18n } from "@marvin-season/i18n-ast/next";
export default withI18n({});
```

## 可选的在线管理

在有持久化存储的 Node 服务上用 `pnpm exec i18n-ast scan --sqlite` 同步 src。check、publish、export 也支持 `--sqlite`。CLI 和服务使用相同工作目录及环境变量。空项目默认使用 data/i18n.sqlite 和 data/locales.json，初始语种为 zh 和 en。可通过 I18N_DATA_DIR 指向持久化目录，I18N_DB、I18N_LOCALES 可分别指定数据库和已有配置文件。首次建库时词库为空，scan 从源码同步原文和引用，同一词条的已有译文和发布历史会保留。默认使用已有 catalog/locales.json，指定数据目录时仅用它初始化语种。

```ts
import {
  catalogPage,
  executeCatalogAction,
  getTranslations,
  previewPublication,
} from "@marvin-season/i18n-ast/server";

const { editVersion } = catalogPage(new URLSearchParams({ locale: "en" }));
executeCatalogAction(
  {
    action: "save",
    draft: { source: "保存", meaning: "", locale: "en", text: "Save" },
  },
  editVersion,
);
const preview = previewPublication();
// 用户确认预览后，提交预览时的版本号
executeCatalogAction({ action: "publish" }, preview.editVersion);
const { messages, locales, revision } = getTranslations();
```

已有词条在 save 时传入 id。支持 addLocale、save、archive、restore、delete、publish 和 release。使用 `candidates(id, locale)` 查找相似译文，`previewPublication(version)` 对比历史版本。发生 CatalogConflict 时刷新数据后再确认操作。管理前端可从 `@marvin-season/i18n-ast/admin` 引入 CatalogView、CatalogAction 等类型和预览工具。

在服务端按请求调用 `getTranslations()`，将 messages 交给 TranslationProvider。草稿发布前不可见。也可以传入 export 生成的资源对象，使用 `--revision` 或 SQLite 模式的 I18N_REVISION 固定版本。

已有管理系统可以直接调用上述方法，也可在宿主完成管理员鉴权后调用 `catalogHandlers.GET(request)` 和 `catalogHandlers.POST(request)`，返回标准 Response。GET 接受 locale、q、filter、page、size 或 preview、target、candidates 参数。POST 接受 JSON `{ command, editVersion }`。包内不提供鉴权、UI 或自动注册的 HTTP 路由。
