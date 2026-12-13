export { default } from "next/link";
export { usePathname } from "next/navigation";
export { useRouter } from "next/navigation";

export function pageHref(path: string, url?: URL) {
  if (!url) return path;
  url.pathname = path;
  return url.href;
}
