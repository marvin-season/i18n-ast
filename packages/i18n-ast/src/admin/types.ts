import type { LocaleOptions } from "../core/config.ts";
import type { Catalog } from "../catalog/index.ts";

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

export type CatalogQuery = {
  locale?: string;
  q?: string;
  filter?: "all" | "missing" | "translated" | "pending" | "archived";
  page?: number;
  size?: 10 | 20 | 50;
  editing?: string;
};

export type CatalogPage = Required<CatalogView>;
export type CatalogEntry = {
  id: string;
  message: Catalog["messages"][string];
  editVersion: number;
};
export type CatalogDraft = {
  source: string;
  meaning: string;
  locale: string;
  text: string;
};

export type CatalogAction =
  | {
      action: "save";
      id?: string;
      draft: CatalogDraft;
    }
  | { action: "archive" | "restore" | "delete"; id: string }
  | { action: "release"; version: number }
  | { action: "publish" };
