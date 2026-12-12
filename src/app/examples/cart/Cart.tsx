"use client";

import { useState } from "react";
import { Headphones, Notebook, Minus, Plus } from "lucide-react";
import { Trans, useTranslation } from "@marvin-season/i18n-ast";
import DemoHeader from "../../../DemoHeader.tsx";
import type { DemoProps } from "../../DemoPage.tsx";

const cls = String.raw;
const stepCls = cls`grid size-10 place-items-center rounded-lg border border-line bg-white enabled:hover:bg-accent-soft enabled:hover:text-accent`;

export default function Cart(props: DemoProps) {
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
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <DemoHeader {...props} />
      <h1 className="mt-8 text-2xl font-semibold">
        <Trans>购物车</Trans>
      </h1>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {items.map(({ name, icon: Icon, price }, i) => (
          <li
            key={i}
            className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 py-5 sm:grid-cols-[auto_1fr_auto_minmax(8rem,auto)] sm:gap-x-6"
          >
            <span
              className={
                i === 0
                  ? "grid size-14 place-items-center rounded-lg bg-accent-soft text-accent"
                  : "grid size-14 place-items-center rounded-lg bg-amber-50 text-amber-800"
              }
            >
              <Icon size={29} strokeWidth={1.6} />
            </span>
            <div>
              <h2 className="font-semibold">{name}</h2>
              <p className="mt-1 text-sm text-muted">
                {money.format(price / 100)}
              </p>
            </div>
            <div
              role="group"
              aria-label={name}
              className="flex items-center max-sm:row-start-2 max-sm:justify-self-start"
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
            </div>
            <span className="text-right font-medium tabular-nums max-sm:col-start-2 max-sm:row-start-2 max-sm:justify-self-end">
              {money.format((price * quantities[i]) / 100)}
            </span>
          </li>
        ))}
      </ul>
      <div
        aria-live="polite"
        className="flex flex-wrap items-baseline justify-between gap-3 py-5"
      >
        <p className="text-muted">
          <Trans>共 {count} 件商品</Trans>
        </p>
        <p className="flex items-baseline gap-3 font-medium">
          <Trans>合计</Trans>
          <strong className="text-2xl text-accent tabular-nums">
            {money.format(total / 100)}
          </strong>
        </p>
      </div>
    </main>
  );
}
