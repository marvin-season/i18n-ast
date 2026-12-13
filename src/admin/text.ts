import { createContext, useContext } from "react";
import type { msg } from "@marvin-season/i18n-ast";
export const AdminText = createContext<
  (source: ReturnType<typeof msg>) => string
>((source) => source.$msg);
export const useAdminText = () => useContext(AdminText);
