import type { Catalog } from "./catalog.ts";

export type CatalogView = {
  editVersion: number;
  messages: Catalog["messages"];
  revision: Catalog["revisions"][number] | undefined;
};

export type CatalogAction =
  | {
      action: "save";
      id?: string;
      draft: { source: string; meaning: string; en: string };
    }
  | { action: "archive" | "restore" | "delete"; id: string }
  | { action: "publish" };
