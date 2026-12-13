"use client";

import { useState } from "react";
import { Headphones, Notebook, Minus, Plus } from "lucide-react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";
import DemoHeader from "../../../DemoHeader.tsx";
import type { DemoProps } from "../../DemoPage.tsx";

const cls = String.raw;
const stepCls = cls`grid size-10 place-items-center rounded-lg border border-line bg-white enabled:hover:bg-accent-soft enabled:hover:text-accent`;

export default function Cart(props: DemoProps) {
  return (
    <main className="@container mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <DemoHeader {...props} />
      <h1 className="mt-8 text-2xl font-semibold">
        <Trans>购物车</Trans>
      </h1>
      <CartContent {...props} />
    </main>
  );
}
export function CartContent(props: DemoProps) {
  const { language, t } = useTranslation();
  const money = new Intl.NumberFormat(
    props.localeOptions[language].formatLocale,
    { style: "currency", currency: "CNY" },
  );
  const [quantities, setQuantities] = useState([1, 2]);
  const items = [
    { name: t("无线耳机"), icon: Headphones, price: 32900 },
    { name: t("方格笔记本"), icon: Notebook, price: 1850 },
  ];
  const total = items.reduce(
    (sum, item, i) => sum + item.price * quantities[i],
    0,
  );
  const count = quantities.reduce((sum, n) => sum + n, 0);
  function adjust(index: number, step: number) {
    setQuantities((current) =>
      current.map((n, i) =>
        i === index ? Math.min(99, Math.max(0, n + step)) : n,
      ),
    );
  }
  return (
    <>
      <ul className="mt-6 grid grid-cols-2 gap-3 @sm:gap-5">
        {items.map(({ name, icon: Icon, price }, i) => (
          <li key={i} className="group min-w-0">
            <div
              className={
                i === 0
                  ? "relative grid h-36 place-items-center overflow-hidden bg-[#fd673b] @sm:h-44"
                  : "relative grid h-36 place-items-center overflow-hidden bg-[#c5b5ff] @sm:h-44"
              }
            >
              <span
                aria-hidden
                className="absolute top-2 left-3 font-mono text-sm font-bold"
              >
                0{i + 1}
              </span>
              <Icon
                aria-hidden
                size={104}
                strokeWidth={1.6}
                className="-rotate-12 drop-shadow-[5px_5px_0_#ffffff90] motion-safe:transition-transform group-hover:rotate-0"
              />
            </div>
            <h2 className="mt-3 text-lg font-bold">{name}</h2>
            <p className="font-mono text-sm text-muted">
              {money.format(price / 100)}
            </p>
            <div
              role="group"
              aria-label={name}
              className="mt-3 flex flex-wrap items-center gap-y-2"
            >
              <button
                className={stepCls}
                aria-label={t("减少")}
                title={t("减少")}
                disabled={!quantities[i]}
                onClick={() => adjust(i, -1)}
              >
                <Minus size={16} />
              </button>
              <span className="w-12 text-center tabular-nums">
                {quantities[i]}
              </span>
              <button
                className={stepCls}
                aria-label={t("增加")}
                title={t("增加")}
                disabled={quantities[i] === 99}
                onClick={() => adjust(i, 1)}
              >
                <Plus size={16} />
              </button>

              <span className="ml-auto text-sm font-bold tabular-nums @max-sm:w-full">
                {money.format((price * quantities[i]) / 100)}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div
        aria-live="polite"
        className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink py-4"
      >
        <p>
          <Trans>共 {count} 件商品</Trans>
        </p>
        <p className="flex flex-wrap items-baseline gap-3">
          <Trans>合计</Trans>
          <strong className="font-mono text-3xl font-black">
            {money.format(total / 100)}
          </strong>
        </p>
      </div>
    </>
  );
}
