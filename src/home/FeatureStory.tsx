"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";

const cls = String.raw;
const tabCls = cls`border-l-2 border-transparent px-3 py-2.5 text-left text-muted hover:text-ink aria-pressed:border-accent aria-pressed:font-medium aria-pressed:text-ink`;
const stepCls = cls`grid size-10 place-items-center rounded-lg border border-line bg-white enabled:hover:bg-accent-soft enabled:hover:text-accent`;

export default function FeatureStory() {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);
  const [count, setCount] = useState(3);
  const [released, setReleased] = useState(false);
  const items = [
    {
      title: t("自动提取词条"),
      body: t(
        "在 JSX 中直接写原文。扫描源码时，i18n-ast 会提取文案并记录文件和行号。",
      ),
    },
    {
      title: t("保留 JSX 结构"),
      body: t(
        "译者可以调整变量、链接和强调文字的顺序，组件的样式和交互保持不变。",
      ),
    },
    {
      title: t("按版本发布"),
      body: t(
        "译文先保存为草稿，核对各语言的变更后一起发布。需要时可以恢复历史版本。",
      ),
    },
  ];

  return (
    <section id="features" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto max-w-[1184px] px-5 py-16 sm:px-8 lg:py-20">
        <h2 className="max-w-3xl text-3xl leading-snug font-semibold text-balance sm:text-4xl">
          <Trans>扫描、改写、发布。词条离开源码之后，只做这三件事。</Trans>
        </h2>
        <div className="mt-10 grid gap-8 md:grid-cols-[minmax(0,16rem)_1fr] md:gap-14">
          <div className="flex gap-1 overflow-x-auto md:flex-col">
            {items.map((item, index) => (
              <button
                key={index}
                type="button"
                aria-pressed={active === index}
                className={tabCls + " shrink-0 md:shrink"}
                onClick={() => setActive(index)}
              >
                {item.title}
              </button>
            ))}
          </div>
          <div key={active} className="min-w-0 motion-safe:animate-rise">
            <h3 className="text-xl font-semibold">{items[active].title}</h3>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
              {items[active].body}
            </p>
            {active === 0 && (
              <p className="mt-6 max-w-xl border-l-2 border-accent bg-white px-4 py-3 font-mono text-sm leading-7">
                t(&quot;自动提取词条&quot;)
              </p>
            )}
            {active === 1 && (
              <div className="mt-6 max-w-xl border border-line bg-white p-5">
                <p className="text-lg leading-8">
                  <Trans>
                    仍有
                    <strong className="mx-1 text-accent">{count}</strong>件
                    <a
                      className="underline decoration-accent/40 underline-offset-4"
                      href="#code"
                    >
                      待发布
                    </a>
                  </Trans>
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    className={stepCls}
                    aria-label={t("减少")}
                    onClick={() => setCount((value) => Math.max(0, value - 1))}
                  >
                    <Minus size={16} />
                  </button>
                  <button
                    type="button"
                    className={stepCls}
                    aria-label={t("增加")}
                    onClick={() => setCount((value) => value + 1)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <p className="mt-4 text-sm leading-6 text-muted">
                  <Trans>
                    切换语言时，数字和强调可以换位置，样式仍由组件决定。
                  </Trans>
                </p>
              </div>
            )}
            {active === 2 && (
              <div className="mt-6 max-w-xl">
                <div className="flex gap-2">
                  {[false, true].map((next) => (
                    <button
                      key={String(next)}
                      type="button"
                      aria-pressed={released === next}
                      className="min-h-10 rounded-lg border border-line bg-white px-3 text-sm text-muted aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
                      onClick={() => setReleased(next)}
                    >
                      {next ? t("已发布") : t("草稿")}
                    </button>
                  ))}
                </div>
                <p
                  key={String(released)}
                  className="mt-4 text-base leading-7 motion-safe:animate-rise"
                >
                  {released
                    ? t("发布之后，页面才使用新译文。")
                    : t("草稿不会替换页面上的文字。")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
