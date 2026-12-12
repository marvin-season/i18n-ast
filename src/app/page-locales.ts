import { cache } from "react";
import { readLocales } from "../server/locales.ts";

export const getPageLocales = cache(readLocales);
