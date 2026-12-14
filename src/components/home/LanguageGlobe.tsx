import { Check } from "lucide-react";
import { useTranslation } from "@marvin-season/i18n-ast";
import { basePath, sitePath } from "../../lib/site/paths.ts";
import locales from "../../../catalog/locales.json";

// Each curve follows an existing orbit from its crossing to a dot in globe.png.
const orbits = [
  { x: 150, y: 237, path: "M673 614 C444 515 203 345 150 237" },
  { x: 1207, y: 299, path: "M673 614 C909 528 1136 393 1207 299" },
  { x: 177, y: 705, path: "M673 614 C480 684 279 731 177 705" },
  { x: 1134, y: 743, path: "M673 614 C846 691 1024 746 1134 743" },
];

export default function LanguageGlobe() {
  const { language, t } = useTranslation();
  const choices = Object.entries(locales);
  const selected = choices.findIndex(([code]) => code === language);
  // Swap the active locale into the center without shuffling the other labels.
  if (selected > 0)
    [choices[0], choices[selected]] = [choices[selected], choices[0]];
  const [[current, active], ...others] = choices;
  const overflow = others.slice(orbits.length);

  return (
    <nav
      id="languages"
      aria-label={t("语言")}
      className="mx-auto w-full max-w-md scroll-mt-12 py-6 lg:max-w-none lg:scale-105"
    >
      <style media="(prefers-reduced-motion: no-preference)">{`
        @view-transition { navigation: auto; }
        ::view-transition-group(*) {
          animation-duration: 420ms;
          animation-timing-function: cubic-bezier(.2, .7, .2, 1);
        }
      `}</style>
      <div className="relative isolate">
        <img
          src={basePath + "/globe.png"}
          fetchPriority="high"
          width={1360}
          height={880}
          alt=""
          className="pointer-events-none w-full select-none motion-safe:[view-transition-name:globe]"
        />
        <span
          lang={current}
          aria-current="page"
          style={{ viewTransitionName: "locale-" + current }}
          className="absolute top-[69.77%] left-[49.49%] z-10 inline-flex max-w-[40%] -translate-1/2 items-center gap-1.5 rounded-full border-2 border-white bg-accent px-3 py-2 text-center text-sm font-semibold text-white shadow-lg shadow-accent/25 sm:px-4 sm:text-base"
        >
          <Check size={16} strokeWidth={2.5} className="shrink-0" />
          {active.label}
        </span>
        {others.slice(0, orbits.length).map(([code, locale], index) => {
          const { x, y, path } = orbits[index];
          return (
            <div className="group" key={code}>
              <svg
                aria-hidden="true"
                viewBox="0 0 1360 880"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                className="pointer-events-none absolute inset-0 size-full text-accent"
              >
                <path
                  d={path}
                  pathLength={1}
                  strokeWidth={7}
                  strokeDasharray={1}
                  strokeDashoffset={1}
                  className="group-focus-within:[stroke-dashoffset:0] group-hover:[stroke-dashoffset:0] motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500"
                />
                <path
                  d={path}
                  pathLength={1}
                  strokeWidth={10}
                  strokeDasharray="0.065 1"
                  strokeDashoffset={0.07}
                  style={{ animationDelay: index * 0.72 + "s" }}
                  className="motion-safe:animate-orbit-signal"
                />
                <circle
                  cx={x}
                  cy={y}
                  r={22}
                  strokeWidth={3}
                  className="fill-accent/10 group-focus-within:fill-accent/30 group-hover:fill-accent/30"
                />
              </svg>
              <a
                href={sitePath(code)}
                hrefLang={code}
                lang={code}
                style={{
                  left: (x / 1360) * 100 + "%",
                  top: (y / 880) * 100 + "%",
                  viewTransitionName: "locale-" + code,
                }}
                className={
                  "absolute flex min-h-12 w-max max-w-[32%] -translate-x-1/2 items-center justify-center rounded-full text-center text-sm font-medium text-ink sm:text-base " +
                  (y < 440 ? "-translate-y-full pb-3" : "pt-3")
                }
              >
                <span className="rounded-full border border-accent/25 bg-white px-3 py-2 shadow-md shadow-accent/10 group-focus-within:border-accent group-focus-within:text-accent group-hover:border-accent group-hover:text-accent motion-safe:transition motion-safe:group-hover:-translate-y-0.5 sm:px-4">
                  {locale.label}
                </span>
              </a>
            </div>
          );
        })}
      </div>
      {overflow.length > 0 && (
        <div className="mt-7 flex flex-wrap justify-center gap-x-5">
          {overflow.map(([code, locale]) => (
            <a
              key={code}
              lang={code}
              hrefLang={code}
              href={sitePath(code)}
              className="py-3 font-medium text-accent hover:underline"
            >
              {locale.label}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}
