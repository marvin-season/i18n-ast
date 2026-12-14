declare module "*.css";

declare module "*/i18n/generated/messages.json" {
  const resources: ReturnType<
    typeof import("@marvin-season/i18n-ast/resources").resourcesFor
  >;
  export default resources;
}
