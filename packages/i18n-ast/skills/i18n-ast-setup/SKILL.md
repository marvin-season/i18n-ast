---
name: i18n-ast-setup
description: 为 React 或 Next.js 项目安装和接入 i18n-ast，配置源码提取、翻译渲染、构建转换，或按需接入 Node SQLite 词库管理。适用于用户要求初始化或补全 i18n-ast 接入时。
---

# 接入 i18n-ast

在目标应用目录检查包管理器、源码根、入口、构建器以及现有翻译与语言偏好。保留无关配置和 UI。已有接入只补缺失项。依赖缺失时用项目包管理器安装 `@marvin-season/i18n-ast` 或用户指定的本地包、工作区包。CLI 命令名为 `i18n-ast`。核对安装包 README 与 Node 版本要求。下文以 pnpm 为例。

## 默认静态模式

1. 从 `@marvin-season/i18n-ast` 导入 `TranslationProvider`，在已有应用入口包裹内容，传入 `initialLocale` 和生成资源的 `messages`。首屏沿用宿主语言，默认 zh。只在目标组件使用 `const { t } = useTranslation()` 和 `t("你好，{{name}}", { name })`。Next App Router 的 Hook 在客户端组件中使用。不要整体改写业务文案。
2. 用项目已有脚本或添加 `i18n:sync`、`i18n:check`、`i18n:export` 分别调用 `i18n-ast scan`、`check`、`export`，各命令使用同一个 `--src`，默认 src。保持既有词库路径，默认 catalog.json。导出用 `--out` 写入单独的生成文件，在首次启动和构建前保证文件存在。已有词库先运行 check 检查范围，避免因扫描不全导致误归档。只在明确授权发布时执行 publish。
3. 使用含变量的 Trans 时，Next.js 16 用 `import { withI18n } from "@marvin-season/i18n-ast/next"` 包裹原配置对象，Vite 参考包 README 的 pre 插件。保留已有插件和脚本，避免重复注册。

## 需要在线词库时

使用有持久化目录的 Node 服务。确保 CLI 和服务使用相同的工作目录、`I18N_DATA_DIR` 和显式指定的 `I18N_DB`、`I18N_LOCALES`。语种配置独立于词条同步。

1. SQLite 首次建库为空。不要生成种子文件、配置种子路径或复制示例数据。将 `i18n:sync` 设为 `i18n-ast scan --sqlite`，将 `i18n:check` 设为 `i18n-ast check --sqlite`。自定义源码目录时两条命令都加相同的 `--src`。
2. 新库首次启动前运行 `pnpm i18n:sync`，再运行 `pnpm i18n:check`。已有库先检查扫描范围和待归档项，确认后同步。同步保留同一 ID 的草稿和发布历史，无法从源码恢复丢失的译文。缺译时回退原文。
3. 服务端按请求调用 `getTranslations()` 读取最新发布版，传递 `initialLocale` 和 `messages` 给 TranslationProvider。禁止在客户端引入 `@marvin-season/i18n-ast/server`。需要导出或明确授权发布时，使用 `export --sqlite` 或 `publish --sqlite`，沿用相同的源码范围。

按需求在宿主已鉴权的服务端调用 `catalogPage`、`previewPublication`、`executeCatalogAction`，或在已有权限检查后调用 `catalogHandlers.GET/POST`。沿用读取时的 editVersion，冲突时保留草稿并重新读取。不要自动创建公开管理接口、示例页、后台 UI 或填充演示数据。

## 验证

运行目标应用的提取检查、类型检查和构建。验证原文回退和现有译文，缺少译文时说明如何编辑和发布。需要试发布时使用隔离的临时词库。报告修改文件、运行命令和未通过的验证。
