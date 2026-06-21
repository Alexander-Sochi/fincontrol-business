"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CircleDollarSign,
  Gauge,
  Minus,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/card";
import {
  type DesktopDashboardOverview as DesktopDashboardOverviewData,
  type DesktopDashboardTone,
} from "@/lib/desktopDashboard";
import { cn } from "@/lib/utils";

const currencyFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

const compactCurrencyFormatter = new Intl.NumberFormat("ru-RU", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const performanceToneStyles: Record<
  DesktopDashboardTone,
  { bar: string; badge: string; dot: string }
> = {
  slate: {
    bar: "bg-slate-500",
    badge: "bg-slate-100 text-slate-700",
    dot: "bg-slate-500",
  },
  blue: {
    bar: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
  },
  emerald: {
    bar: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  amber: {
    bar: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  rose: {
    bar: "bg-rose-500",
    badge: "bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
};

function formatCurrency(value: number) {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

function formatCompactCurrency(value: number) {
  const normalizedValue = Number.isFinite(value) ? value : 0;
  return `${compactCurrencyFormatter.format(normalizedValue)} ₽`;
}

function formatPercent(value: number) {
  const normalizedValue = Number.isFinite(value) ? value : 0;
  return `${Math.round(normalizedValue)}%`;
}

function RevenueTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { label?: string; value?: number } }>;
}) {
  const point = payload?.[0]?.payload;

  if (!active || !point) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 shadow-xl backdrop-blur">
      <p className="text-xs text-slate-500">{point.label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-950">
        {formatCurrency(point.value ?? 0)}
      </p>
    </div>
  );
}

export default function DesktopDashboardOverview({
  data,
}: {
  data: DesktopDashboardOverviewData;
}) {
  const revenueChange = data.revenue.changePercent;
  const revenueTrend =
    revenueChange > 0 ? "up" : revenueChange < 0 ? "down" : "flat";
  const RevenueTrendIcon =
    revenueTrend === "up"
      ? ArrowUpRight
      : revenueTrend === "down"
        ? ArrowDownRight
        : Minus;
  const revenueData = [
    {
      label: "Прошлый месяц",
      shortLabel: "Прошлый",
      value: data.revenue.previous,
      color: "#cbd5e1",
    },
    {
      label: "Текущий месяц",
      shortLabel: "Текущий",
      value: data.revenue.current,
      color: "#3b82f6",
    },
  ];

  const hasPayments = data.liquidity.payments > 0;
  const liquidityData = hasPayments
    ? [
        {
          name: "Покрыто",
          value: data.liquidity.covered,
          color: "#10b981",
        },
        {
          name: "Не покрыто",
          value: data.liquidity.shortfall,
          color: "#f43f5e",
        },
      ].filter((item) => item.value > 0)
    : [{ name: "Выплат нет", value: 1, color: "#dbeafe" }];
  const hasShortfall = data.liquidity.shortfall > 0;

  return (
    <section aria-labelledby="desktop-overview-title">
      <div className="mb-3 flex flex-col gap-2 sm:mb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">
            <BarChart3 className="h-4 w-4" />
            Аналитика
          </div>
          <h2
            id="desktop-overview-title"
            className="mt-1 text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl"
          >
            Картина месяца
          </h2>
        </div>
        <p className="max-w-xl text-sm leading-6 text-slate-500 sm:text-right">
          Сравнение ключевых показателей без лишних таблиц
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="overflow-hidden rounded-[24px] border border-blue-100 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.13),transparent_38%),linear-gradient(145deg,#ffffff,#f8fbff)] p-4 shadow-[0_28px_70px_-50px_rgba(37,99,235,0.45)] sm:p-5 xl:col-span-5 xl:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-500">Выручка</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                {formatCurrency(data.revenue.current)}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
                Прошлый месяц: {formatCurrency(data.revenue.previous)}
              </p>
            </div>
            <div
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                revenueTrend === "up" && "bg-emerald-100 text-emerald-700",
                revenueTrend === "down" && "bg-rose-100 text-rose-700",
                revenueTrend === "flat" && "bg-slate-100 text-slate-600",
              )}
            >
              <RevenueTrendIcon className="h-3.5 w-3.5" />
              {revenueChange > 0 ? "+" : ""}
              {formatPercent(revenueChange)}
            </div>
          </div>

          <div className="mt-5 h-[210px] w-full sm:h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={revenueData}
                margin={{ top: 10, right: 4, bottom: 0, left: -16 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#e2e8f0"
                  strokeDasharray="4 5"
                />
                <XAxis
                  dataKey="shortLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  tickFormatter={formatCompactCurrency}
                  width={68}
                />
                <Tooltip
                  content={<RevenueTooltip />}
                  cursor={{ fill: "rgba(59,130,246,0.05)", radius: 12 }}
                />
                <Bar dataKey="value" radius={[10, 10, 4, 4]} minPointSize={5}>
                  {revenueData.map((item) => (
                    <Cell key={item.label} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="overflow-hidden rounded-[24px] border border-emerald-100 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.13),transparent_42%),linear-gradient(145deg,#ffffff,#f7fffb)] p-4 shadow-[0_28px_70px_-50px_rgba(5,150,105,0.4)] sm:p-5 xl:col-span-3 xl:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Покрытие выплат
              </p>
              <p className="mt-1 text-xs text-slate-400">горизонт 7 дней</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CircleDollarSign className="h-5 w-5" />
            </span>
          </div>

          <div className="relative mx-auto mt-3 h-[190px] max-w-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={liquidityData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={82}
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={hasShortfall ? 3 : 0}
                  cornerRadius={8}
                  stroke="transparent"
                >
                  {liquidityData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                {hasPayments ? (
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                ) : null}
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-semibold tracking-tight text-slate-950">
                {hasPayments
                  ? formatPercent(data.liquidity.coveragePercent)
                  : "—"}
              </span>
              <span className="mt-1 text-xs text-slate-500">
                {hasPayments ? "покрыто" : "нет выплат"}
              </span>
            </div>
          </div>

          <div
            className={cn(
              "rounded-2xl border px-3 py-2.5 text-sm",
              hasShortfall
                ? "border-rose-100 bg-rose-50 text-rose-700"
                : "border-emerald-100 bg-emerald-50 text-emerald-700",
            )}
          >
            <span className="font-medium">
              {hasShortfall
                ? `Не хватает ${formatCurrency(data.liquidity.shortfall)}`
                : hasPayments
                  ? "Выплаты обеспечены остатком"
                  : "На 7 дней выплат не запланировано"}
            </span>
          </div>
        </Card>

        <Card className="overflow-hidden rounded-[24px] border border-slate-200 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.1),transparent_42%),linear-gradient(145deg,#ffffff,#fafaff)] p-4 shadow-[0_28px_70px_-50px_rgba(15,23,42,0.4)] sm:p-5 xl:col-span-4 xl:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">План / факт</p>
              <p className="mt-1 text-xs text-slate-400">
                исполнение финансовых ориентиров
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <Gauge className="h-5 w-5" />
            </span>
          </div>

          <div className="mt-6 space-y-6">
            {data.performance.map((item) => {
              const styles = performanceToneStyles[item.tone];
              const hasPlan = item.plan > 0;
              const progressWidth = hasPlan
                ? Math.max(2, Math.min(item.percent, 100))
                : 0;
              const overPlan = hasPlan && item.percent > 100;

              return (
                <div key={item.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn("h-2 w-2 rounded-full", styles.dot)}
                        />
                        <p className="truncate text-sm font-medium text-slate-800">
                          {item.label}
                        </p>
                        <span className="text-[11px] text-slate-400">
                          {item.period}
                        </span>
                      </div>
                      <p className="mt-1 pl-4 text-xs text-slate-500">
                        {formatCurrency(item.fact)} из{" "}
                        {formatCurrency(item.plan)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold",
                        styles.badge,
                      )}
                    >
                      {hasPlan ? formatPercent(item.percent) : "нет плана"}
                    </span>
                  </div>
                  <div className="relative mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-700",
                        styles.bar,
                      )}
                      style={{ width: `${progressWidth}%` }}
                    />
                    {overPlan ? (
                      <span className="absolute right-0 top-0 h-full w-1.5 rounded-full bg-slate-800" />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-slate-200/80 pt-4 text-xs leading-5 text-slate-500">
            <span className="h-2 w-2 shrink-0 rounded-full bg-slate-800" />
            Метка справа показывает превышение 100%
          </div>
        </Card>
      </div>
    </section>
  );
}
