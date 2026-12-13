"use client";
import { AdminText } from "./admin/text.ts";
import { useState, useEffect } from "react";
import { Trans, msg, useTranslation } from "@marvin-season/i18n-ast";
import {
  BookOpen,
  ArrowUpRight,
  Copy,
  ShoppingCart,
  CalendarClock,
  Receipt,
  Braces,
  Minus,
  Plus,
} from "lucide-react";
import { pageHref } from "./navigation.ts";
import type { DemoProps } from "./app/DemoPage.tsx";
import { CartContent } from "./app/examples/cart/Cart.tsx";
import { MeetingContent } from "./app/examples/meeting/Meeting.tsx";
import TypeField from "./static/TypeField.tsx";
import Inspector from "./Inspector.tsx";
import orders from "./orders.json";
const menuLabel = msg("订单", { meaning: "导航菜单" });
const productLabel = msg("订单", { meaning: "商品列表" });
const orderCount = msg("共 {{count}} 笔订单");
const repo = "https://github.com/marvin-season/i18n-ast";
const install = "pnpm add @marvin-season/i18n-ast";

export default function App(props: DemoProps) {
  const { language, changeLanguage, t } = useTranslation();
  const [scene, setScene] = useState("Cart.tsx");
  const [copied, setCopied] = useState("");
  const [code, setCode] = useState(language);
  const active = props.localeOptions[code] ? code : language;
  useEffect(() => {
    if (language !== active) void changeLanguage(active);
  }, [language, active, changeLanguage]);
  function select(next: string) {
    setCode(next);
    void changeLanguage(next);
    document.documentElement.lang = next;
    history.replaceState(history.state, "", pageHref("/" + next));
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(install);
      setCopied(t("已复制"));
    } catch {
      setCopied(t("请手动复制"));
    }
    setTimeout(() => setCopied(""), 2000);
  }

  const scenes = [
    { id: "Cart.tsx", label: t("购物车"), Icon: ShoppingCart },
    { id: "Meeting.tsx", label: t("会议时间"), Icon: CalendarClock },
    { id: "orders.json", label: t("订单记录示例"), Icon: Receipt },
    { id: "App.tsx", label: t("变量"), Icon: Braces },
  ];
  return (
    <main className="min-h-screen bg-white text-[#172622] [overflow-wrap:anywhere]">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm sm:px-8">
        <button
          onClick={copy}
          title={t("复制命令")}
          className="flex items-center gap-2 font-mono text-xs hover:text-emerald-700 sm:text-sm"
        >
          <span className="text-orange-600">$</span>
          {install}
          <Copy size={15} />
          <span role="status">{copied}</span>
        </button>
        <nav className="flex gap-5">
          <a
            className="flex items-center gap-2"
            href={repo + "/tree/master/packages/i18n-ast#readme"}
          >
            <BookOpen size={16} />
            <Trans>文档</Trans>
          </a>
          <a className="flex items-center gap-1" href={repo}>
            GitHub
            <ArrowUpRight size={16} />
          </a>
        </nav>
      </header>
      <section className="relative isolate border-y border-black/10 bg-[#cdf65d] pt-7 pb-16 text-center md:py-10">
        <TypeField />
        <div className="relative mx-auto max-w-md px-3">
          <h1 className="font-mono text-6xl font-black sm:text-[108px] sm:leading-none">
            i18n<span className="text-orange-600">-</span>ast
          </h1>
          <p className="mt-4 text-xl font-semibold">
            <Trans>用原文写 React</Trans>
          </p>
          <nav
            aria-label={t("语言")}
            className="mt-4 flex flex-wrap justify-center gap-x-2 text-sm"
          >
            {Object.entries(props.localeOptions).map(([key, { label }]) => (
              <a
                key={key}
                href={pageHref("/" + key)}
                lang={key}
                hrefLang={key}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  select(key);
                }}
                aria-current={key === active ? "page" : undefined}
                className="px-3 py-2 hover:underline aria-[current=page]:bg-ink aria-[current=page]:font-bold aria-[current=page]:text-white"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl px-4 sm:px-8 lg:grid-cols-[55%_45%]">
        <section aria-label={t("国际化演示")} className="min-w-0 py-5 lg:pr-8">
          <nav className="flex flex-wrap gap-x-5 border-b border-line text-sm">
            {scenes.map(({ id, label, Icon }) => (
              <button
                key={id}
                aria-pressed={scene === id}
                onClick={() => setScene(id)}
                className="flex items-center gap-1.5 border-b-2 border-transparent py-3 text-muted aria-pressed:border-emerald-700 aria-pressed:font-bold aria-pressed:text-emerald-800"
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
          <div className="@container" hidden={scene !== "Cart.tsx"}>
            <CartContent {...props} />
          </div>
          <div className="@container" hidden={scene !== "Meeting.tsx"}>
            <MeetingContent {...props} />
          </div>
          <div hidden={scene !== "orders.json"} className="overflow-x-auto">
            <OrderTable locale={props.localeOptions[language].formatLocale} />
          </div>
          <div hidden={scene !== "App.tsx"}>
            <Variables />
          </div>
        </section>
        <AdminText.Provider value={t}>
          <Inspector {...props} language={active} scene={scene} />
        </AdminText.Provider>
      </div>
    </main>
  );
}
function Variables() {
  const { t } = useTranslation();
  const [count, setCount] = useState(1);
  const [input, setInput] = useState("");

  const name = input.trim() || <Trans>访客</Trans>;
  return (
    <div className="space-y-5 py-6">
      <h2 className="bg-[#c5b5ff] p-6 text-3xl font-bold" aria-live="polite">
        <Trans>欢迎回来，{name}！</Trans>
      </h2>
      <button
        className="text-accent underline"
        onClick={() => setInput(t("张三"))}
      >
        <Trans>张三</Trans>
      </button>
      <label className="grid gap-2 text-sm">
        <Trans>显示名称</Trans>
        <input
          className="rounded border border-line p-3"
          value={input}
          maxLength={40}
          placeholder={t("输入你的名字")}
          onChange={(e) => setInput(e.target.value)}
        />
      </label>
      <div className="flex items-center gap-4 border-y border-line py-3">
        <button
          className="p-2"
          aria-label={t("减少")}
          onClick={() => setCount(count - 1)}
        >
          <Minus size={18} />
        </button>
        <Trans>
          当前数字：<strong>{count}</strong>
        </Trans>
        <button
          className="p-2"
          aria-label={t("增加")}
          onClick={() => setCount(count + 1)}
        >
          <Plus size={18} />
        </button>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <dt>
          <Trans>导航菜单</Trans>
        </dt>
        <dd>{t(menuLabel)}</dd>
        <dt>
          <Trans>商品列表</Trans>
        </dt>
        <dd>{t(productLabel)}</dd>
      </dl>
    </div>
  );
}
function OrderTable({ locale }: { locale: string }) {
  const { t } = useTranslation();
  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const currencyFormat = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "CNY",
  });

  return (
    <section className="mt-5">
      <h2 className="mb-3 font-semibold">
        {t(orderCount, { count: orders.length })}
      </h2>
      {orders.map((order) => (
        <article
          key={order.id}
          className="mb-3 flex flex-wrap items-center justify-between gap-3 border-l-8 border-ink bg-paper p-4 font-mono"
        >
          <div>
            <h3 className="font-bold">
              <span className="sr-only">
                <Trans>订单号</Trans>
              </span>
              #{order.id}
            </h3>
            <span className="sr-only">
              <Trans>日期</Trans>
            </span>
            <time className="text-sm text-muted" dateTime={order.date}>
              {dateFormat.format(new Date(order.date))}
            </time>
          </div>
          <strong className="text-xl">
            <span className="sr-only">
              <Trans>金额</Trans>
            </span>
            {currencyFormat.format(order.total)}
          </strong>
          <span className="border-l border-dashed border-muted pl-3 text-sm">
            <span className="sr-only">
              <Trans>状态</Trans>
            </span>
            {t(order.status)}
          </span>
        </article>
      ))}
    </section>
  );
}
