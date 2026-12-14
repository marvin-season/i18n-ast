export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function sitePath(locale: string, admin = false) {
  return basePath + "/" + locale + (admin ? "/admin/" : "/");
}
