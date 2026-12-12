# i18n-ast

React 18+ 的原文翻译 SDK。提取命令使用 Node 22.18+ 的 22.x 或 24.11+。在工作区根目录运行 `pnpm sdk:pack`，然后在宿主项目运行 `pnpm add /path/to/i18n-ast-0.1.0.tgz`。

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
import { TranslationProvider, Trans, useTranslation } from "i18n-ast";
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

宿主通过 `onLanguageChange` 持久化偏好。带变量的 Trans 须在 JSX 编译前执行转换。Webpack 配置 `{ test: /\\.[jt]sx$/, exclude: /node_modules/, enforce: "pre", loader: require.resolve("i18n-ast/loader") }`，Vite 可使用以下插件。

```js
import { transformTrans } from "i18n-ast/extract";

export default {
  plugins: [
    {
      name: "i18n-ast",
      enforce: "pre",
      transform(code, id) {
        if (/\\.[jt]sx$/.test(id) && !id.includes("node_modules"))
          return transformTrans(code, id);
      },
    },
  ],
};
```

浏览器可使用 `i18n-ast/core` 的 messageId 和 validateTranslation。Node 工具可使用 `i18n-ast/catalog`、`i18n-ast/extract` 和 `i18n-ast/resources`。
