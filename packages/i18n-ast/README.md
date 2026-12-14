# @marvin-season/i18n-ast

在 React 中写原文，扫描源码生成词条，默认从 JSON 渲染译文。运行时基于 react-i18next 和 i18next。使用本包的 Hook 和组件，提取器按导入绑定识别调用，直接从 react-i18next 导入的同名函数不会被提取。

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
```

`scan` 默认生成或合并 `catalog.json`，保留已有译文。可用 `--src` 和 `--catalog` 修改路径。`check` 校验引用。直接读取文件时无需管理后台、存储适配器或发布步骤。

```tsx
import { TranslationProvider } from "@marvin-season/i18n-ast";
import { messagesFromCatalog } from "@marvin-season/i18n-ast/resources";
import catalog from "./catalog.json";
import { Cart } from "./Cart";

const locales = { zh: { label: "简体中文" }, en: { label: "English" } };
const messages = messagesFromCatalog(catalog, locales);

export default function App() {
  return (
    <TranslationProvider initialLocale="en" messages={messages}>
      <Cart count={2} />
    </TranslationProvider>
  );
}
```

`messagesFromCatalog` 直接使用活跃词条的 translations，包括尚未发布的修改。需要隔离草稿时使用版本流程。先执行 `pnpm exec i18n-ast publish`，再执行 `pnpm exec i18n-ast export --locales locales.json --out src/messages.json`。导出语种取自项目配置或显式的语种配置文件，未提供配置时仅输出 zh。可用 `--revision` 固定版本。

## 统一配置

CLI 自动加载项目根目录 `i18n.config.ts` 的默认导出。下面的 Next.js 项目由宿主提供存储。继续使用文件词库时省略 adapter 和对应导入。

```ts
import { adapter } from "./catalog-adapter.ts";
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
  adapter,
  src: "src",
  out: "src/messages.json",
} satisfies I18nConfig;
```

原文目前固定为 zh。预设须包含 zh 和 i18next.lng 指定的语言。显式 CLI 参数可以覆盖 src 和 out。语种仅通过项目配置维护。新增语种后重新加载配置，静态站需要重新构建。管理接口不提供语种增删操作。

将配置的 `i18next` 字段传给 TranslationProvider 的同名属性。它使用原生 InitOptions。initialLocale 和 fallbackLocale 分别优先于 lng 和 fallbackLng。未指定 supportedLngs 时按合并后的资源推导。后台译文按 messageId 合并到默认命名空间，覆盖同 ID 资源。SDK 的 t 使用生成的 ID 查询，不直接按原文键查询。

## Next.js 路径语种

在 next.config.ts 包裹已有配置，注册 Turbopack 和 Webpack 的 JSX 转换。

```ts
import { withI18n } from "@marvin-season/i18n-ast/next";
import i18n from "./i18n.config";

export default withI18n({}, i18n);
```

路由由宿主创建。以下是配置了持久化 adapter 的示例。页面示意放在 src/app/[locale]/page.tsx，Cart 是上面的客户端组件。布局也要使用路径参数设置 html lang。

```tsx
import { notFound } from "next/navigation";
import { TranslationProvider } from "@marvin-season/i18n-ast";
import { getTranslations, projectStore } from "@marvin-season/i18n-ast/server";
import i18n from "../../../i18n.config";
import { Cart } from "../../Cart";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const store = await projectStore();
  const { locales, messages } = getTranslations(await store.read());
  if (!Object.hasOwn(locales, locale)) notFound();
  return (
    <TranslationProvider initialLocale={locale} messages={messages} i18next={i18n.i18next}>
      <Cart count={2} />
    </TranslationProvider>
  );
}
```

路径切换时替换首段并保留子路径，导航链接使用相同前缀。根路径可重定向到预设语言。仅调用 changeLanguage 不会更新 URL。若配置含函数，在客户端包装组件中仅导入独立的 i18next 选项，避免跨服务端边界传函数。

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

## 可选的持久化词库

宿主实现 `CatalogAdapter` 的两个方法，可以接入 MySQL、Redis 或第三方服务。SDK 负责词条 CRUD、校验、分页、发布和恢复。从 `@marvin-season/i18n-ast/server` 或浏览器可用的 `@marvin-season/i18n-ast/admin` 导入 `CatalogAdapter`、`CatalogState` 和 `createCatalogStore`。

```ts
interface CatalogAdapter {
  read(): Promise<CatalogState | undefined>;
  compareAndSet(expected: number | undefined, next: CatalogState): Promise<boolean>;
}
```

- `read()` 读取一致的完整快照。仅在尚未初始化时返回 undefined，读取失败应抛错。快照包含 catalog（词条、引用、草稿和历史发布）和 editVersion。语种由配置提供，通过 store.read().then(view => view.locales) 读取。
- `compareAndSet` 需要原子操作。expected 为 undefined 时仅允许首次插入，否则只在当前 editVersion 等于 expected 时写入整个 next。成功返回 true，版本冲突返回 false，其他错误直接抛出。使用 next 自带的 editVersion，避免二次递增。发布版本和编辑版本分别计数。
- 直接注入时调用 `const store = createCatalogStore(adapter, locales)`。Node 也可调用 `const store = await projectStore()`，和 CLI 共用项目根目录的 `i18n.config.ts`。可用 `I18N_CONFIG` 指定配置路径。配置由 Node 直接加载，请随服务部署配置及依赖，使用完整导入扩展名，避免顶层 await 和客户端导入存储代码。
- 配置 adapter 后执行 `pnpm exec i18n-ast scan`，将源码词条同步到存储。随后可从运营后台编辑并发布。按请求调用 `getTranslations(await store.read())` 即可读取最新发布版本，无需导出或重新部署。静态站使用构建时的资源，需要重新构建。显式传 `--catalog` 可切回文件流程。

### 挂载内置接口

在支持服务端路由的 Next.js 项目中，按上文配置 adapter，再创建 `src/app/api/catalog/route.ts`。宿主决定路径和访问控制，无需再实现词条 CRUD。

```ts
import { catalogHandlers } from "@marvin-season/i18n-ast/server";

export const { GET, POST } = catalogHandlers;
```

未配置 adapter 时，以上接口返回 404，保持默认 JSON 流程。也可以直接导出 `createCatalogStore(adapter, locales).catalogHandlers` 中的 GET 和 POST。其他框架可以用标准 Request 和 Response 对接这两个处理器。

### 自定义运营界面

从浏览器入口创建客户端，接口地址使用宿主实际挂载路径。以下函数展示列表、编辑与发布，界面可分别绑定到查询、保存和确认发布操作。

```ts
import { createCatalogClient, CatalogRequestError } from "@marvin-season/i18n-ast/admin";

const client = createCatalogClient("/api/catalog");
const query = { locale: "en", size: 20 } as const;
const page = await client.list(query);
const rows = page.paging.ids.map(id => ({ id, ...page.messages[id] }));

async function openEditor(id: string) {
  const { message, editVersion } = await client.get(id);
  const { source, meaning } = message;
  return {
    text: message.translations[query.locale] ?? "",
    async save(text: string) {
      try {
        return await client.update(
          id, { source, meaning, locale: query.locale, text }, editVersion, query,
        );
      } catch (error) {
        if (error instanceof CatalogRequestError && error.status === 409) {
          return { draft: text, latest: await client.get(id) };
        }
        throw error;
      }
    },
  };
}

async function review() {
  const preview = await client.preview();
  return {
    rows: preview.rows,
    confirm: () => client.publish(preview.editVersion, query),
  };
}
```

写操作使用打开编辑器或预览时的 `editVersion`，返回更新后的列表页。可将当前查询条件作为最后一个参数传给写操作。收到 409 时让用户核对新旧值，避免自动覆盖。客户端还接受第二个参数 `(url, init) => Promise<Response>`，可接入宿主请求封装。

| 客户端方法 | 用途 |
| --- | --- |
| `list(query)`、`get(id)` | 搜索、分页、按 ID 查询单条详情与编辑版本 |
| `create(draft, editVersion)`、`update(id, draft, editVersion)` | 新增或更新一个语种的草稿。draft 包含 source、meaning、locale、text，空译文表示清除 |
| `delete(id, editVersion)`、`archive(id, editVersion)`、`restore(id, editVersion)` | 管理没有源码引用的词条。有引用的原文由源码维护 |
| `candidates(id, locale)` | 查询相似译文 |
| `preview(version?)`、`publish(editVersion)`、`release(version, editVersion)` | 预览当前变更或指定历史版本、发布、恢复历史快照 |

`CatalogClient`、`CatalogDraft`、`CatalogEntry`、`CatalogQuery` 和 `CatalogPage` 均由 `/admin` 导出。语种只能从配置读取。

### 服务端 API

| 接口 | 用途 |
| --- | --- |
| getTranslations(await store.read(), resources) | 获取语种、最新发布译文和版本。可选的导出资源提供原文及固定版本 |
| store.sync(sources) | 合并源码扫描结果，保留草稿与历史 |
| store.getEntry(id) | 查询单条记录及当前编辑版本，找不到时返回 undefined |
| store.catalogPage(params) | 分页读取草稿、引用和 editVersion，参数为 URLSearchParams |
| store.executeCatalogAction(command, editVersion) | 保存、归档、恢复、删除、发布或重新发布历史版本，返回写入后的状态 |
| store.previewPublication(version) | 预览发布差异 |
| store.catalogHandlers.GET / POST | 处理标准 Request 并返回 Response。GET 支持 id、locale、q、filter、page、size、preview、target、candidates。POST 使用 JSON 传入 `{ command, editVersion }`，冲突返回 409 |

`/server` 也直接导出按项目配置加载的 catalogHandlers。发生编辑冲突后刷新数据再确认操作。宿主提供管理 UI、路由和访问控制。`/admin` 子入口导出类型及预览工具，`/core` 提供 messageId、msg 和 validateTranslation。工具层可使用 `/catalog`、`/extract` 和 `/resources`。
