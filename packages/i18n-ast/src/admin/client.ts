import type { Preview } from "./changes.ts";
import type {
  Candidate,
  CatalogAction,
  CatalogDraft,
  CatalogEntry,
  CatalogPage,
  CatalogQuery,
} from "./types.ts";

export class CatalogRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "CatalogRequestError";
    this.status = status;
  }
}

export function createCatalogClient(
  endpoint: string,
  transport: (url: string, init: RequestInit) => Promise<Response> = fetch,
) {
  async function request<T>(
    query: Record<string, string | number | undefined>,
    body?: { command: CatalogAction; editVersion: number },
  ): Promise<T> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, String(value));
    }
    const url = params.size
      ? endpoint + (endpoint.includes("?") ? "&" : "?") + params
      : endpoint;
    const response = await transport(
      url,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : { method: "GET", cache: "no-store" },
    );
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new CatalogRequestError(
        response.status,
        error?.error ?? "词库请求失败",
      );
    }
    return response.json();
  }

  function write(
    command: CatalogAction,
    editVersion: number,
    query: CatalogQuery = {},
  ) {
    return request<CatalogPage>(query, { command, editVersion });
  }

  return {
    list: (query: CatalogQuery = {}) => request<CatalogPage>(query),
    get: (id: string) => request<CatalogEntry>({ id }),
    candidates: (id: string, locale: string) =>
      request<Candidate[]>({ candidates: id, locale }),
    create: (draft: CatalogDraft, editVersion: number, query?: CatalogQuery) =>
      write({ action: "save", draft }, editVersion, query),
    update: (
      id: string,
      draft: CatalogDraft,
      editVersion: number,
      query?: CatalogQuery,
    ) => write({ action: "save", id, draft }, editVersion, query),
    delete: (id: string, editVersion: number, query?: CatalogQuery) =>
      write({ action: "delete", id }, editVersion, query),
    archive: (id: string, editVersion: number, query?: CatalogQuery) =>
      write({ action: "archive", id }, editVersion, query),
    restore: (id: string, editVersion: number, query?: CatalogQuery) =>
      write({ action: "restore", id }, editVersion, query),
    preview: (target?: number) => request<Preview>({ preview: 1, target }),
    publish: (editVersion: number, query?: CatalogQuery) =>
      write({ action: "publish" }, editVersion, query),
    release: (version: number, editVersion: number, query?: CatalogQuery) =>
      write({ action: "release", version }, editVersion, query),
  };
}

export type CatalogClient = ReturnType<typeof createCatalogClient>;
