"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";

const samples = {
  component: `import { Trans, useTranslation } from "@marvin-season/i18n-ast";

export function Notice({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <section>
      <p>{t("共 {{count}} 件商品", { count })}</p>
      <Trans>
        仍有<strong>{count}</strong>件<a href="#code">待发布</a>
      </Trans>
    </section>
  );
}`,
  outside: `import { msg } from "@marvin-season/i18n-ast";

const title = msg("自动提取词条");

// messages.json
{ "label": { "$msg": "订单", "meaning": "导航菜单" } }`,
  cli: `pnpm exec i18n-ast scan
pnpm exec i18n-ast check
pnpm exec i18n-ast publish
pnpm exec i18n-ast export --out src/messages.json`,
} as const;

const cls = String.raw;
const tabCls = cls`min-h-9 rounded-md px-2.5 text-sm text-white/70 aria-pressed:bg-white/10 aria-pressed:text-white`;

export default function CodeSample() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<keyof typeof samples>("component");
  const [copied, setCopied] = useState<boolean>();
  const notes = {
    component: t("组件里用 t() 或 Trans 写原文。"),
    outside: t("组件外的文案用 msg()。JSON 里用 $msg。"),
    cli: t("扫描源码，检查引用，发布快照，再导出页面资源。"),
  };
  const labels = {
    component: t("在组件里"),
    outside: t("组件外"),
    cli: t("命令"),
  };

  async function copy() {
    try {
      await navigator.clipboard.writeText(samples[tab]);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    setTimeout(() => setCopied(undefined), 2000);
  }

  return (
    <section id="code" className="scroll-mt-20 border-t border-line bg-white">
      <div className="mx-auto grid max-w-[1184px] items-start gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-14 lg:py-20">
        <div>
          <h2 className="text-3xl leading-snug font-semibold text-balance sm:text-4xl">
            <Trans>同一条词条，三种入口</Trans>
          </h2>
          <p
            key={tab}
            className="mt-4 text-base leading-7 text-muted motion-safe:animate-rise"
          >
            {notes[tab]}
          </p>
        </div>
        <div className="min-w-0">
          <div className="bg-ink text-white">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2">
              <div className="flex flex-wrap gap-1">
                {(Object.keys(samples) as (keyof typeof samples)[]).map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={tab === key}
                      className={tabCls}
                      onClick={() => {
                        setTab(key);
                        setCopied(undefined);
                      }}
                    >
                      {labels[key]}
                    </button>
                  ),
                )}
              </div>
              <button
                type="button"
                title={t("复制代码")}
                className="grid size-9 shrink-0 place-items-center text-white/80 hover:text-white"
                onClick={() => void copy()}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <pre
              key={tab}
              className="overflow-x-auto p-4 font-mono text-[13px] leading-6 motion-safe:animate-rise"
            >
              <code>{samples[tab]}</code>
            </pre>
          </div>
          <p
            className="mt-3 min-h-6 text-sm leading-6 text-muted"
            role="status"
          >
            {copied === undefined ? "" : copied ? t("已复制") : t("请手动复制")}
          </p>
        </div>
      </div>
    </section>
  );
}
