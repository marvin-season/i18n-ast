import { cache } from "react";
import { readLocales } from "@marvin-season/i18n-ast/server";

export const getPageLocales = cache(readLocales);
