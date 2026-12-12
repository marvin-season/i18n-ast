import type { LocaleOptions, LocaleDraft } from "./config.ts";
import type { Catalog } from "i18n-ast/catalog";

export type Candidate = {
  id: string;
  source: string;
  meaning: string;
  archived: boolean;
  text: string;
  score: number;
};
export type CatalogView = {
  paging?: {
    ids: string[];
    page: number;
    total: number;
    pending: number;
    filled: number;
    active: number;
    locale: string;
  };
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
  | { action: "release"; version: number }
  | { action: "publish" };
