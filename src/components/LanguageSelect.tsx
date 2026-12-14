import { ChevronDown, Languages } from "lucide-react";
import { useTranslation } from "@marvin-season/i18n-ast";
import type { LocaleOptions } from "@marvin-season/i18n-ast/admin";
import { sitePath } from "../lib/site/paths.ts";

export default function LanguageSelect({
  locales,
  admin = false,
}: {
  locales: LocaleOptions;
  admin?: boolean;
}) {
  const { language, t } = useTranslation();
  return (
    <label className="relative flex items-center gap-2 text-sm hover:text-accent">
      <Languages size={18} className="pointer-events-none absolute left-2" />
      <select
        aria-label={t("语言")}
        value={language}
        className="h-10 max-w-40 cursor-pointer appearance-none rounded-md pr-6 pl-9 max-sm:max-w-10 max-sm:p-0 max-sm:text-transparent [&>option]:text-ink"
        onChange={(event) =>
          location.assign(sitePath(event.target.value, admin))
        }
      >
        {Object.entries(locales).map(([code, option]) => (
          <option value={code} key={code} lang={code}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-1 max-sm:hidden"
      />
    </label>
  );
}
