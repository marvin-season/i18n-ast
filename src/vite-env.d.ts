declare module "virtual:i18n-messages" {
  export const revision: number;
  export const messages:
    Record<"zh" | "en", Record<string, string>> | undefined;
  export const urls: Record<"zh" | "en", string> | undefined;
}
