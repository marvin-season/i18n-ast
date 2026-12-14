---
name: i18n-ast-setup
description: 为 React 或 Next.js 项目安装和接入 i18n-ast，配置源码提取、翻译渲染、构建转换，或按需接入自定义存储的词库管理。适用于用户要求初始化或补全 i18n-ast 接入时。
---

# 接入 i18n-ast

先查看宿主的包管理器、源码目录、路由和已有配置。按宿主约定安装 @marvin-season/i18n-ast，使用包的公开入口。CLI 使用 Node 22.18+ 的 22.x 或 24.11+。

## 选择存储

默认运行 i18n-ast scan 生成 catalog.json，编辑词条的 translations 后执行 check。使用 /resources 的 messagesFromCatalog(catalog, locales) 直接渲染，无需发布、数据库或管理路由。语种仅在项目配置中声明，必须包含 zh。新增语种时修改配置并重新构建，不提供运行时增删入口。

仅当需要持久化后台时，由宿主实现 /server 的 CatalogAdapter。read 返回包含 catalog 和 editVersion 的 CatalogState 或 undefined，compareAndSet 按预期版本原子写入，首次仅插入，冲突返回 false。项目根目录 i18n.config.ts 默认导出满足 /next 的 I18nConfig 的配置，指定 sourceLocale 为 zh，提供 locales 和 adapter。CLI 与运行时使用同一配置。保留已有译文和历史。

## 页面接入

1. 使用包导出的 useTranslation、Trans 和 msg。t 接受原文及内联插值对象。常量用 msg，JSON 用带 $msg 字段的对象，在渲染时调用 t。不要把未标记的动态字符串直接传给 t。
2. 用 TranslationProvider 包裹组件，传入 messagesFromCatalog 的结果或服务端 getTranslations(await store.read()) 的 messages。使用原生选项时传 i18next 属性。配置含函数时从客户端导入。
3. Next.js 使用 withI18n 包裹现有配置，有项目配置时传第二个参数。带变量的 Trans 需要前置转换。其他构建工具参考包 README 的 loader 和 transformTrans 示例。
4. 使用路径语种时，读取 [locale] 的异步 params，核对当前语种表。让页面 lang、initialLocale、导航和语言切换使用相同代码，保留子路径。不要用 Cookie 覆盖显式路径。保留管理和 API 的独立路径。
5. 需要持久化管理时由宿主提供 adapter 并运行 scan。服务端路由导出 /server 的 catalogHandlers.GET 和 POST，或直接使用 createCatalogStore(adapter, locales).catalogHandlers。未配置 adapter 时项目接口返回 404。
6. 自定义管理界面使用 /admin 的 createCatalogClient(接口地址)。list、get、create、update、delete、archive、restore 和 candidates 用于管理词条，preview、publish 和 release 用于发布与恢复。提交编辑时使用读取记录时的 editVersion，发布时使用预览的 editVersion。遇到 409 时保留用户输入并核对最新值。管理 UI 和访问控制由宿主实现。不要在浏览器导入 Node 接口。

## 验收

运行扫描和检查，核对引用、占位符和缺译回退。验证构建、不同语种直达和切换后的刷新。在线模式验证草稿隔离及发布后读取，使用隔离数据验证写操作。说明修改文件、执行结果和剩余限制。
