import { createContext } from "react";

export type RequestCatalog = (
  url: string,
  init?: RequestInit,
) => Promise<Response>;
export const CatalogRequest = createContext<RequestCatalog>((url, init) =>
  fetch(url, init),
);
