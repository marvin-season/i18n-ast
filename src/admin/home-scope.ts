export const headline = "用原文写 React";
export const introduction =
  "在 JSX 里写原文，从源码提取词条，再编辑和发布译文。这个官网就用同一套流程维护。";
export const homeScope = "src/App.tsx";

export function homeCatalogParams(locale: string) {
  return new URLSearchParams({ q: homeScope, locale, size: "50" });
}
