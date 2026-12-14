import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import {
  Trans,
  TranslationProvider,
  useTranslation,
} from "@marvin-season/i18n-ast";
import locales from "../../../catalog/locales.json";
import { messages } from "../../lib/site/provider.tsx";

export default function Playground() {
  const { t, language } = useTranslation();

  const [target, setTarget] = useState<string>(
    language === "zh"
      ? (Object.keys(locales).find((code) => code !== language) ?? language)
      : language,
  );
  const [count, setCount] = useState(3);
  return (
    <section
      id="playground"
      aria-label={t("在线示例")}
      className="grid scroll-mt-6 overflow-hidden rounded-2xl border border-line bg-paper md:grid-cols-2"
    >
      <div className="min-w-0 bg-[#111a31] text-white">
        <div className="flex min-h-15 items-center gap-2 border-b border-white/10 px-6 font-mono text-sm">
          <span className="text-blue-300">&lt;/&gt;</span> Inbox.tsx
        </div>
        <pre className="overflow-auto px-5 py-9 text-[13px] leading-7 sm:px-8 sm:text-sm">
          <code>
            <span className="text-violet-300">const</span>
            {" count = "}
            <span className="text-amber-200">{count}</span>
            {";\n\n"}
            <span className="text-sky-300">{"<Trans>"}</span>
            {"\n  你有"}
            <span className="text-sky-300">{"<strong>"}</span>
            {"{count}"}
            <span className="text-sky-300">{"</strong>"}</span>
            {"条未读消息\n"}
            <span className="text-sky-300">{"</Trans>"}</span>
          </code>
        </pre>
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex min-h-15 items-center justify-between gap-3 border-b border-line px-5 text-sm font-medium sm:px-6">
          {t("实时预览")}
          <select
            value={target}
            aria-label={t("目标语种")}
            className="min-w-0 max-w-1/2 cursor-pointer rounded-md border border-line bg-white px-2 py-1.5"
            onChange={(event) => setTarget(event.target.value)}
          >
            {Object.entries(locales).map(([code, locale]) => (
              <option key={code} value={code}>
                {locale.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid flex-1 place-content-center justify-items-center gap-6 p-7 text-center">
          <p
            aria-live="polite"
            lang={target}
            className="text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            <TranslationProvider initialLocale={target} messages={messages}>
              <Trans>
                你有<strong className="mx-1 text-accent">{count}</strong>
                条未读消息
              </Trans>
            </TranslationProvider>
          </p>
          <div className="flex items-center rounded-lg border border-line bg-white text-sm">
            <button
              className="grid size-10 place-items-center hover:text-accent"
              aria-label={t("减少")}
              onClick={() => setCount(count - 1)}
              disabled={!count}
            >
              <Minus size={16} />
            </button>
            <span className="min-w-10 font-mono tabular-nums">{count}</span>
            <button
              className="grid size-10 place-items-center hover:text-accent"
              aria-label={t("增加")}
              onClick={() => setCount(count + 1)}
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
