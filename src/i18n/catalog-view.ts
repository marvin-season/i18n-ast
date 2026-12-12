import type { LocaleOptions, LocaleDraft } from "./config.ts";
import type { Catalog } from "./catalog.ts";

export type CatalogView = {
  locales: LocaleOptions;
  editVersion: number;
  messages: Catalog["messages"];
  revision: Catalog["revisions"][number] | undefined;
};

export type CatalogAction =
  | { action: "addLocale"; draft: LocaleDraft }
  | {
      action: "save";
      id?: string;
      draft: { source: string; meaning: string; locale: string; text: string };
    }
  | { action: "archive" | "restore" | "delete"; id: string }
  | { action: "publish" };
