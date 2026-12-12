import { cache } from "react";
import { readLocales } from "i18n-ast/server";

export const getPageLocales = cache(readLocales);
