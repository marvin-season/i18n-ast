"use client";

import { useState } from "react";
import { Globe2 } from "lucide-react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";
import DemoHeader from "../../../DemoHeader.tsx";
import type { DemoProps } from "../../DemoPage.tsx";

export default function Meeting(props: DemoProps) {
  const { t, language } = useTranslation();
  const locale = props.localeOptions[language].formatLocale;
  const [value, setValue] = useState("2026-12-15T16:30");
  const date = new Date(value + "Z");
  const valid = value && Number.isFinite(date.getTime());
  const cities = [
    [t("上海"), "Asia/Shanghai"],
    [t("东京"), "Asia/Tokyo"],
    [t("巴黎"), "Europe/Paris"],
    [t("纽约"), "America/New_York"],
  ];
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <DemoHeader {...props} />
      <h1 className="mt-8 text-2xl font-semibold">
        <Trans>会议时间</Trans>
      </h1>
      <div className="mt-5 grid items-start gap-6 border-t border-line py-6 md:grid-cols-[17rem_1fr] md:gap-12">
        <label className="grid min-w-0 gap-3 text-sm font-medium">
          <span className="flex items-center gap-2">
            <Globe2 size={18} className="text-accent" />
            <Trans>开始时间</Trans> (UTC)
          </span>
          <input
            type="datetime-local"
            required
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-white px-3 py-2 text-base"
          />
        </label>
        <dl className="divide-y divide-line" aria-live="polite">
          {cities.map(([city, timeZone]) => (
            <div
              key={timeZone}
              className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0"
            >
              <dt className="font-semibold">{city}</dt>
              <dd className="text-right">
                {valid ? (
                  <time dateTime={date.toISOString()}>
                    <span className="block text-xl font-semibold tabular-nums">
                      {new Intl.DateTimeFormat(locale, {
                        timeZone,
                        timeStyle: "short",
                      }).format(date)}
                    </span>
                    <span className="text-sm text-muted">
                      {new Intl.DateTimeFormat(locale, {
                        timeZone,
                        dateStyle: "full",
                      }).format(date)}
                    </span>
                  </time>
                ) : (
                  "–"
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </main>
  );
}
