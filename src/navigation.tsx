import type { ComponentProps } from "react";

export function useRouter() {
  return { refresh: () => location.reload() };
}

export function usePathname() {
  if (typeof location === "undefined") return "/zh";
  return new URLSearchParams(location.search).get("page") || "/zh";
}

export function pageHref(path: string) {
  return "?page=" + (path === "/" ? "/zh" : path);
}

export default function Link({ href, ...props }: ComponentProps<"a">) {
  return <a {...props} href={pageHref(href || "/")} />;
}
