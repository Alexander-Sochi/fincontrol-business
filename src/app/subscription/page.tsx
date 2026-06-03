"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createSubscriptionCheckout,
  fetchSubscriptionPlans,
  getApiErrorMessage,
} from "@/lib/subscription";
import { cn, formatCurrency } from "@/lib/utils";
import { useStore } from "@/store/store";
import type {
  SubscriptionPlan,
  SubscriptionPlanPeriod,
} from "@/types/subscription";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CreditCard,
  LayoutDashboard,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

type StatusCard = {
  title: string;
  value: string;
  description: string;
  icon: ReactNode;
  accent?: "default" | "amber" | "blue" | "emerald";
};

type PlanPresentation = {
  accent: "slate" | "blue" | "emerald";
  description: string;
  eyebrow: string;
  featured?: boolean;
  features: string[];
  icon: ReactNode;
};

const DEFAULT_PERIODS = [1, 2, 3, 12] as const;
const HIDDEN_PLAN_CODES = new Set(["базовая"]);

const buildFallbackPeriods = (
  monthlyPrice: number,
  monthsList: readonly number[] = DEFAULT_PERIODS,
): SubscriptionPlanPeriod[] =>
  monthsList.map((months) => ({
    months,
    discountAmount: 0,
    totalAmount: monthlyPrice * months,
  }));

const fallbackPlans: SubscriptionPlan[] = [
  {
    planCode: "basic",
    name: "Базовый",
    monthlyPrice: 1990,
    currency: "RUB",
    periods: buildFallbackPeriods(1990),
  },
  {
    planCode: "marketplace",
    name: "Маркетплейс",
    monthlyPrice: 3990,
    currency: "RUB",
    periods: buildFallbackPeriods(3990),
  },
];

const planPresentationMap: Record<string, PlanPresentation> = {
  basic: {
    accent: "emerald",
    eyebrow: "Для бизнеса",
    description:
      "Ежедневный финансовый контроль и ключевые отчеты для команды.",
    features: [
      "Финансовые отчеты",
      "Рабочий стол с метриками",
      "Пользователи и роли",
      "Стандартная поддержка",
    ],
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  marketplace: {
    accent: "blue",
    eyebrow: "Рост e-commerce",
    description:
      "Расширенный тариф для продаж на маркетплейсах и e-commerce-аналитики.",
    features: [
      "Все возможности тарифа Базовый",
      "Отчеты по маркетплейсам",
      "Аналитика каналов продаж",
      "Приоритетная поддержка",
    ],
    featured: true,
    icon: <ShoppingBag className="h-5 w-5" />,
  },
};

const formatLicenseDate = (value?: string | Date | null) => {
  if (!value) {
    return "Не указано";
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Не указано";
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
};

const getMonthWord = (months: number) => {
  const mod10 = months % 10;
  const mod100 = months % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return "месяц";
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return "месяца";
  }

  return "месяцев";
};

const formatMonthsLabel = (months: number) =>
  `${months} ${getMonthWord(months)}`;

const addMonths = (date: Date, months: number) => {
  const nextDate = new Date(date);
  nextDate.setMonth(nextDate.getMonth() + months);
  return nextDate;
};

const getBillingBaseDate = (licenseStop?: string | null) => {
  const now = new Date();

  if (!licenseStop) {
    return now;
  }

  const parsedDate = new Date(licenseStop);

  if (Number.isNaN(parsedDate.getTime())) {
    return now;
  }

  return parsedDate > now ? parsedDate : now;
};

const getProjectedLicenseEndDate = (
  licenseStop: string | null | undefined,
  months: number,
) => formatLicenseDate(addMonths(getBillingBaseDate(licenseStop), months));

const getSelectedPeriod = (
  plan: SubscriptionPlan,
  selectedMonths?: number,
): SubscriptionPlanPeriod | null =>
  plan.periods.find((period) => period.months === selectedMonths) ??
  plan.periods[0] ??
  null;

const getPeriodMonthlyPrice = (period: SubscriptionPlanPeriod) =>
  period.months > 0 ? period.totalAmount / period.months : period.totalAmount;

const getBestPeriod = (plan: SubscriptionPlan): SubscriptionPlanPeriod | null =>
  plan.periods.reduce<SubscriptionPlanPeriod | null>(
    (bestPeriod, currentPeriod) => {
      if (!bestPeriod) {
        return currentPeriod;
      }

      if (currentPeriod.discountAmount > bestPeriod.discountAmount) {
        return currentPeriod;
      }

      if (currentPeriod.discountAmount < bestPeriod.discountAmount) {
        return bestPeriod;
      }

      if (
        getPeriodMonthlyPrice(currentPeriod) < getPeriodMonthlyPrice(bestPeriod)
      ) {
        return currentPeriod;
      }

      if (
        getPeriodMonthlyPrice(currentPeriod) > getPeriodMonthlyPrice(bestPeriod)
      ) {
        return bestPeriod;
      }

      return currentPeriod.months > bestPeriod.months
        ? currentPeriod
        : bestPeriod;
    },
    null,
  );

const getDefaultPeriodMonths = (plan: SubscriptionPlan) => {
  const bestPeriod = getBestPeriod(plan);

  if (bestPeriod && bestPeriod.discountAmount > 0) {
    return bestPeriod.months;
  }

  return plan.periods[0]?.months ?? 1;
};

const getMonthlySavings = (
  plan: SubscriptionPlan,
  period: SubscriptionPlanPeriod | null,
) => {
  if (!period || plan.monthlyPrice <= 0) {
    return 0;
  }

  return Math.max(plan.monthlyPrice - getPeriodMonthlyPrice(period), 0);
};

const getPlanPresentation = (plan: SubscriptionPlan): PlanPresentation =>
  planPresentationMap[plan.planCode] ?? {
    accent: "slate",
    eyebrow: "Тариф",
    description: "Выберите срок оплаты и подключите тариф прямо из кабинета.",
    features: [
      "Стоимость и периоды загружаются автоматически",
      "Оплата доступна онлайн",
    ],
    icon: <CreditCard className="h-5 w-5" />,
  };

const getOrderedPlans = (plans: SubscriptionPlan[]) => {
  const order = new Map([
    ["basic", 0],
    ["marketplace", 1],
  ]);

  return [...plans]
    .filter((plan) => !HIDDEN_PLAN_CODES.has(plan.planCode))
    .map((plan) => ({
      ...plan,
      periods: [...plan.periods].sort((firstPeriod, secondPeriod) => {
        return firstPeriod.months - secondPeriod.months;
      }),
    }))
    .sort((firstPlan, secondPlan) => {
      const firstOrder =
        order.get(firstPlan.planCode) ?? Number.MAX_SAFE_INTEGER;
      const secondOrder =
        order.get(secondPlan.planCode) ?? Number.MAX_SAFE_INTEGER;

      return firstOrder - secondOrder;
    });
};

const syncSelectedMonths = (
  nextPlans: SubscriptionPlan[],
  previousSelection: Record<string, number>,
) => {
  const nextSelection = { ...previousSelection };

  nextPlans.forEach((plan) => {
    const existingSelection = previousSelection[plan.planCode];
    const hasExistingSelection = plan.periods.some(
      (period) => period.months === existingSelection,
    );

    if (hasExistingSelection) {
      return;
    }

    nextSelection[plan.planCode] = getDefaultPeriodMonths(plan);
  });

  return nextSelection;
};

const resolvePaymentStatus = (searchParams: URLSearchParams) =>
  searchParams.get("paymentStatus") || searchParams.get("payment");

const getPaymentStatusFeedback = (
  paymentStatus: string | null,
  orderId: string | null,
) => {
  if (paymentStatus === "fail") {
    return {
      title: "Оплата не завершена",
      description: orderId
        ? `Платеж ${orderId} не подтвердился. Можно выбрать другой срок и попробовать еще раз.`
        : "Платеж не подтвердился. Можно выбрать другой срок и попробовать еще раз.",
      type: "error" as const,
    };
  }

  if (paymentStatus === "canceled") {
    return {
      title: "Оплата отменена",
      description: orderId
        ? `Вы вернулись к тарифам без изменений по подписке. Номер заказа: ${orderId}.`
        : "Вы вернулись на страницу тарифов без изменений по подписке.",
      type: "error" as const,
    };
  }

  if (paymentStatus === "success") {
    return {
      title: "Оплата подтверждена",
      description: orderId
        ? `Подписка обновлена. Заказ ${orderId} подтвержден.`
        : "Подписка обновлена. Возвращаем вас в профиль компании.",
      type: "success" as const,
    };
  }

  return null;
};

const loadPlansWithFallback = async () => {
  try {
    const plans = await fetchSubscriptionPlans();

    return {
      plans,
      isFallback: false,
      errorMessage: null as string | null,
    };
  } catch (error) {
    console.error("Failed to load subscription plans:", error);

    return {
      plans: fallbackPlans,
      isFallback: true,
      errorMessage: getApiErrorMessage(
        error,
        "Не удалось загрузить тарифы. Показываем резервные значения.",
      ),
    };
  }
};

function SubscriptionStatusCard({
  title,
  value,
  description,
  icon,
  accent = "default",
}: StatusCard) {
  const accentStyles = {
    default: {
      wrap: "border-slate-200 bg-white",
      icon: "bg-slate-100 text-slate-700",
      line: "bg-slate-300",
    },
    amber: {
      wrap: "border-amber-200 bg-[linear-gradient(180deg,#fffbeb_0%,#ffffff_100%)]",
      icon: "bg-amber-100 text-amber-700",
      line: "bg-amber-400",
    },
    blue: {
      wrap: "border-blue-200 bg-[linear-gradient(180deg,#eff6ff_0%,#ffffff_100%)]",
      icon: "bg-blue-100 text-blue-700",
      line: "bg-blue-500",
    },
    emerald: {
      wrap: "border-emerald-200 bg-[linear-gradient(180deg,#ecfdf5_0%,#ffffff_100%)]",
      icon: "bg-emerald-100 text-emerald-700",
      line: "bg-emerald-500",
    },
  }[accent];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[22px] border px-4 py-4 shadow-[0_24px_64px_-48px_rgba(15,23,42,0.42)] lg:px-5",
        accentStyles.wrap,
      )}
    >
      <div className={cn("absolute inset-x-0 top-0 h-1", accentStyles.line)} />

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {title}
          </div>
          <div className="mt-2 break-words text-xl font-semibold tracking-tight text-slate-950">
            {value}
          </div>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]",
            accentStyles.icon,
          )}
        >
          {icon}
        </div>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-600 lg:text-[13px]">
        {description}
      </p>
    </div>
  );
}

function TariffCardSkeleton() {
  return (
    <div className="flex min-h-[620px] w-full min-w-0 flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_28px_80px_-56px_rgba(15,23,42,0.36)]">
      <Skeleton className="h-1.5 w-full rounded-none" />
      <div className="flex h-full flex-col p-5 2xl:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-12 w-12 rounded-[18px]" />
        </div>

        <div className="mt-5 rounded-[22px] border border-slate-100 bg-slate-50/80 p-4">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="mt-2 h-4 w-32" />
        </div>

        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[86px] rounded-[20px]" />
          ))}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-[70px] rounded-[18px]" />
          ))}
        </div>

        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-start gap-2">
              <Skeleton className="mt-0.5 h-4 w-4 rounded-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>

        <Skeleton className="mt-auto h-11 rounded-2xl" />
      </div>
    </div>
  );
}

function TariffCard({
  plan,
  currentPlanName,
  licenseStop,
  checkoutPlanCode,
  selectedMonths,
  onSelectMonths,
  onCheckout,
}: {
  plan: SubscriptionPlan;
  currentPlanName: string;
  licenseStop?: string | null;
  checkoutPlanCode: string | null;
  selectedMonths?: number;
  onSelectMonths: (planCode: string, months: number) => void;
  onCheckout: (plan: SubscriptionPlan) => void;
}) {
  const presentation = getPlanPresentation(plan);
  const selectedPeriod = getSelectedPeriod(plan, selectedMonths);
  const bestPeriod = getBestPeriod(plan);
  const isCurrentPlan =
    currentPlanName.trim().toLowerCase() === plan.name.trim().toLowerCase();
  const isPendingCheckout = checkoutPlanCode === plan.planCode;
  const isFreePlan = (selectedPeriod?.totalAmount ?? plan.monthlyPrice) <= 0;
  const selectedMonthlyPrice = selectedPeriod
    ? getPeriodMonthlyPrice(selectedPeriod)
    : plan.monthlyPrice;
  const monthlySavings = getMonthlySavings(plan, selectedPeriod);
  const accentStyles = {
    slate: {
      badge: "border-slate-200 bg-slate-100 text-slate-700",
      icon: "bg-slate-950 text-white",
      card: "border-slate-200 shadow-[0_28px_80px_-56px_rgba(15,23,42,0.42)]",
      header: "from-slate-50 via-white to-white",
      rail: "from-slate-900 via-slate-600 to-slate-300",
      pricePanel: "border-slate-200 bg-slate-50/80",
      period: "border-slate-200 hover:border-slate-300 hover:bg-slate-50/90",
      periodActive:
        "border-slate-950 bg-slate-950 text-white shadow-[0_24px_44px_-30px_rgba(15,23,42,0.7)]",
      summary: "border-slate-200 bg-slate-50/90",
      button: "bg-slate-950 text-white hover:bg-slate-800",
      support: "bg-slate-100 text-slate-700",
      dot: "bg-slate-500",
    },
    emerald: {
      badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
      icon: "bg-emerald-100 text-emerald-700",
      card: "border-emerald-200 shadow-[0_30px_84px_-58px_rgba(16,185,129,0.48)]",
      header: "from-emerald-50 via-white to-white",
      rail: "from-emerald-500 via-teal-400 to-blue-400",
      pricePanel: "border-emerald-100 bg-emerald-50/70",
      period:
        "border-emerald-100 hover:border-emerald-300 hover:bg-emerald-50/80",
      periodActive:
        "border-emerald-500 bg-[linear-gradient(135deg,#10b981_0%,#14b8a6_100%)] text-white shadow-[0_24px_44px_-30px_rgba(16,185,129,0.78)]",
      summary: "border-emerald-100 bg-emerald-50/80",
      button: "bg-emerald-600 text-white hover:bg-emerald-700",
      support: "bg-emerald-100 text-emerald-700",
      dot: "bg-emerald-500",
    },
    blue: {
      badge: "border-blue-200 bg-blue-50 text-blue-700",
      icon: "bg-blue-100 text-blue-700",
      card: "border-blue-300 shadow-[0_34px_90px_-58px_rgba(37,99,235,0.5)]",
      header: "from-blue-50 via-white to-white",
      rail: "from-blue-600 via-sky-400 to-emerald-400",
      pricePanel: "border-blue-100 bg-blue-50/70",
      period: "border-blue-100 hover:border-blue-300 hover:bg-blue-50/80",
      periodActive:
        "border-blue-600 bg-[linear-gradient(135deg,#2563eb_0%,#3b82f6_100%)] text-white shadow-[0_24px_44px_-30px_rgba(37,99,235,0.78)]",
      summary: "border-blue-100 bg-blue-50/80",
      button: "bg-blue-600 text-white hover:bg-blue-700",
      support: "bg-blue-100 text-blue-700",
      dot: "bg-blue-500",
    },
  }[presentation.accent];

  return (
    <article
      className={cn(
        "group relative flex w-full min-w-0 flex-col overflow-hidden rounded-[28px] border bg-white transition duration-300 hover:-translate-y-0.5",
        accentStyles.card,
      )}
    >
      <div
        className={cn(
          "h-1.5 w-full bg-[linear-gradient(90deg,var(--tw-gradient-stops))]",
          accentStyles.rail,
        )}
      />

      {presentation.featured ? (
        <div className="absolute right-5 top-5 z-10 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-700 shadow-[0_18px_40px_-30px_rgba(37,99,235,0.55)] backdrop-blur">
          <Sparkles className="h-3.5 w-3.5" />
          Лучший выбор
        </div>
      ) : null}

      <div
        className={cn(
          "border-b border-slate-200 bg-[linear-gradient(180deg,var(--tw-gradient-stops))] px-4 py-4 2xl:px-5",
          accentStyles.header,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={`rounded-full px-3 py-1 text-[11px] ${accentStyles.badge}`}
              >
                {presentation.eyebrow}
              </Badge>

              {isCurrentPlan ? (
                <Badge className="rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] text-emerald-700">
                  Текущий тариф
                </Badge>
              ) : null}

              {bestPeriod?.discountAmount ? (
                <Badge className="rounded-full border-amber-200 bg-amber-50 px-3 py-1 text-[11px] text-amber-700">
                  До {formatCurrency(bestPeriod.discountAmount)} выгоды
                </Badge>
              ) : null}
            </div>

            <h2 className="mt-2 text-[1.45rem] font-semibold tracking-tight text-slate-950 2xl:text-[1.65rem]">
              {plan.name}
            </h2>
            <p className="mt-1.5 max-w-[620px] text-[13px] leading-5 text-slate-600 2xl:text-sm">
              {presentation.description}
            </p>
          </div>

          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-[16px] shadow-[0_18px_38px_-28px_rgba(15,23,42,0.55)]",
              accentStyles.icon,
            )}
          >
            {presentation.icon}
          </div>
        </div>
      </div>

      <div className="flex h-full flex-col p-4 2xl:p-5">
        <div
          className={cn("rounded-[22px] border p-3", accentStyles.pricePanel)}
        >
          <div className="flex flex-col gap-4 min-[720px]:flex-row min-[720px]:items-end min-[720px]:justify-between">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Стоимость месяца
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-[1.8rem] font-semibold leading-none tracking-tight text-slate-950 2xl:text-[2rem]">
                  {formatCurrency(selectedMonthlyPrice)}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  / мес
                </span>
              </div>
            </div>

            <div className="min-w-[150px] rounded-[16px] border border-white/80 bg-white/75 px-3 py-2 text-left shadow-sm min-[720px]:text-right">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                К оплате
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-950">
                {isFreePlan
                  ? "без оплаты"
                  : selectedPeriod
                    ? formatCurrency(selectedPeriod.totalAmount)
                    : "в месяц"}
              </div>
            </div>
          </div>

          {monthlySavings > 0 && selectedPeriod ? (
            <div className="mt-3 flex items-start gap-2 rounded-[16px] border border-white/70 bg-white/70 px-3 py-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                <TrendingDown className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-950">
                  Чем дольше срок, тем дешевле месяц
                </div>
                <div className="mt-0.5 text-xs leading-5 text-slate-600 2xl:text-sm">
                  При оплате на {formatMonthsLabel(selectedPeriod.months)} месяц
                  дешевле на{" "}
                  <span className="font-semibold text-slate-950">
                    {formatCurrency(monthlySavings)}
                  </span>
                  .
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Матрица оплаты
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                Выберите срок, итог и экономия пересчитаются сразу
              </div>
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-500 sm:flex">
              <span className={cn("h-2 w-2 rounded-full", accentStyles.dot)} />
              Online checkout
            </div>
          </div>

          <div className="mt-2 grid gap-2 md:grid-cols-2">
            {plan.periods.map((period) => {
              const isSelected = selectedPeriod?.months === period.months;
              const isBestDeal =
                bestPeriod?.months === period.months &&
                period.discountAmount > 0;
              const periodMonthlyPrice = getPeriodMonthlyPrice(period);
              const periodScale = bestPeriod
                ? Math.max(
                    22,
                    Math.min(100, (period.months / bestPeriod.months) * 100),
                  )
                : 100;

              return (
                <button
                  key={period.months}
                  type="button"
                  className={cn(
                    "relative min-h-[72px] w-full overflow-hidden rounded-[18px] border px-3 py-2.5 text-left transition duration-200",
                    isSelected
                      ? accentStyles.periodActive
                      : accentStyles.period,
                  )}
                  onClick={() => onSelectMonths(plan.planCode, period.months)}
                >
                  <div className="relative z-10 grid h-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">
                          {formatMonthsLabel(period.months)}
                        </span>

                        {isBestDeal ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-semibold 2xl:text-[10px] ${
                              isSelected
                                ? "bg-white/15 text-white"
                                : accentStyles.support
                            }`}
                          >
                            Выгоднее всего
                          </span>
                        ) : null}
                      </div>

                      <div
                        className={`mt-1.5 whitespace-nowrap text-[11px] leading-4 ${
                          isSelected ? "text-white/80" : "text-slate-500"
                        }`}
                      >
                        {formatCurrency(periodMonthlyPrice)} / мес
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="whitespace-nowrap text-[13px] font-semibold leading-4">
                        {formatCurrency(period.totalAmount)}
                      </div>
                      {period.discountAmount > 0 ? (
                        <div
                          className={`mt-1 whitespace-nowrap text-[11px] leading-4 ${
                            isSelected ? "text-white/80" : "text-emerald-600"
                          }`}
                        >
                          Экономия {formatCurrency(period.discountAmount)}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div
                    className={cn(
                      "absolute inset-x-3 bottom-2.5 h-1 overflow-hidden rounded-full",
                      isSelected ? "bg-white/20" : "bg-slate-100",
                    )}
                  >
                    <div
                      className={cn(
                        "h-full rounded-full",
                        isSelected ? "bg-white/80" : accentStyles.dot,
                      )}
                      style={{ width: `${periodScale}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {selectedPeriod ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div
              className={cn(
                "rounded-[16px] border px-3 py-2",
                accentStyles.summary,
              )}
            >
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Срок
              </div>
              <div className="mt-1.5 text-sm font-semibold text-slate-950">
                {formatMonthsLabel(selectedPeriod.months)}
              </div>
            </div>

            <div className="rounded-[16px] border border-slate-200 bg-slate-50/80 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Активно до
              </div>
              <div className="mt-1.5 text-sm font-semibold text-slate-950">
                {getProjectedLicenseEndDate(licenseStop, selectedPeriod.months)}
              </div>
            </div>

            <div className="rounded-[16px] border border-emerald-100 bg-emerald-50/80 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
                Экономия
              </div>
              <div className="mt-1.5 text-sm font-semibold text-emerald-700">
                {formatCurrency(selectedPeriod.discountAmount)}
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {presentation.features.map((feature) => (
            <div key={feature} className="flex items-start gap-2">
              <div
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                  presentation.featured
                    ? "bg-blue-50 text-blue-700"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                <Check className="h-3 w-3" />
              </div>
              <span className="text-xs leading-5 text-slate-700 2xl:text-[13px]">
                {feature}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-auto pt-4">
          <Button
            type="button"
            className={cn(
              "h-10 w-full rounded-2xl px-5 text-sm font-semibold shadow-[0_22px_48px_-34px_rgba(15,23,42,0.75)]",
              accentStyles.button,
            )}
            disabled={!selectedPeriod || isPendingCheckout || isFreePlan}
            onClick={() => onCheckout(plan)}
          >
            {isPendingCheckout ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Переходим к оплате
              </>
            ) : isFreePlan ? (
              isCurrentPlan ? (
                "Текущий бесплатный тариф"
              ) : (
                "Бесплатный тариф"
              )
            ) : (
              <>
                Оплатить {formatCurrency(selectedPeriod?.totalAmount ?? 0)}
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function SubscriptionPage() {
  const profileData = useStore((store) => store.profileData);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [isUsingFallbackPlans, setIsUsingFallbackPlans] = useState(false);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [checkoutPlanCode, setCheckoutPlanCode] = useState<string | null>(null);
  const [selectedMonthsByPlan, setSelectedMonthsByPlan] = useState<
    Record<string, number>
  >({});

  const currentPlan = profileData?.LicenseTypeName || "Тариф не выбран";
  const licenseEndDate = formatLicenseDate(profileData?.LicenseDateStop);

  const orderedPlans = useMemo(() => getOrderedPlans(plans), [plans]);

  const bestOffer = useMemo(() => {
    return orderedPlans.reduce<{
      plan: SubscriptionPlan;
      period: SubscriptionPlanPeriod;
    } | null>((bestMatch, plan) => {
      const bestPeriod = getBestPeriod(plan);

      if (!bestPeriod || bestPeriod.discountAmount <= 0) {
        return bestMatch;
      }

      if (!bestMatch) {
        return { plan, period: bestPeriod };
      }

      if (bestPeriod.discountAmount > bestMatch.period.discountAmount) {
        return { plan, period: bestPeriod };
      }

      return bestMatch;
    }, null);
  }, [orderedPlans]);

  useEffect(() => {
    let isMounted = true;

    const loadPlans = async () => {
      setIsLoadingPlans(true);

      const nextState = await loadPlansWithFallback();

      if (!isMounted) {
        return;
      }

      const nextPlans = getOrderedPlans(nextState.plans);

      setPlans(nextPlans);
      setSelectedMonthsByPlan((previousSelection) =>
        syncSelectedMonths(nextPlans, previousSelection),
      );
      setIsUsingFallbackPlans(nextState.isFallback);
      setPlansError(nextState.errorMessage);
      setIsLoadingPlans(false);
    };

    void loadPlans();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const paymentStatus = resolvePaymentStatus(searchParams);
    const orderId = searchParams.get("orderId");
    const feedback = getPaymentStatusFeedback(paymentStatus, orderId);

    if (!feedback) {
      return;
    }

    if (feedback.type === "success") {
      toast.success(feedback.title, {
        id: "subscription-payment-status",
        description: feedback.description,
      });
    } else {
      toast.error(feedback.title, {
        id: "subscription-payment-status",
        description: feedback.description,
      });
    }

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("payment");
    nextParams.delete("paymentStatus");
    nextParams.delete("orderId");

    const nextUrl = nextParams.size
      ? `${pathname}?${nextParams.toString()}`
      : pathname;

    router.replace(nextUrl);
  }, [pathname, router, searchParams]);

  const handlePlansReload = async () => {
    setIsLoadingPlans(true);

    const nextState = await loadPlansWithFallback();

    const nextPlans = getOrderedPlans(nextState.plans);

    setPlans(nextPlans);
    setSelectedMonthsByPlan((previousSelection) =>
      syncSelectedMonths(nextPlans, previousSelection),
    );
    setIsUsingFallbackPlans(nextState.isFallback);
    setPlansError(nextState.errorMessage);
    setIsLoadingPlans(false);

    if (!nextState.errorMessage) {
      toast.success("Тарифы обновлены", {
        id: "subscription-plans-reload",
        description: "Актуальные цены и периоды оплаты загружены.",
      });
    }
  };

  const handlePeriodChange = (planCode: string, months: number) => {
    setSelectedMonthsByPlan((previousSelection) => ({
      ...previousSelection,
      [planCode]: months,
    }));
  };

  const handleCheckout = async (plan: SubscriptionPlan) => {
    const selectedPeriod = getSelectedPeriod(
      plan,
      selectedMonthsByPlan[plan.planCode],
    );

    if (!selectedPeriod || selectedPeriod.totalAmount <= 0) {
      return;
    }

    if (typeof window === "undefined") {
      return;
    }

    setCheckoutPlanCode(plan.planCode);

    try {
      const origin = window.location.origin;
      const checkout = await createSubscriptionCheckout({
        planCode: plan.planCode,
        months: selectedPeriod.months,
        successUrl: `${origin}/settings/profile?payment=success`,
        failUrl: `${origin}/subscription?payment=fail`,
      });

      window.location.assign(checkout.checkoutUrl);
    } catch (error) {
      toast.error("Не удалось открыть оплату", {
        id: `subscription-checkout-${plan.planCode}`,
        description: getApiErrorMessage(
          error,
          "Попробуйте еще раз чуть позже или обновите список тарифов.",
        ),
      });
      setCheckoutPlanCode(null);
    }
  };

  const bestOfferValue = bestOffer
    ? `до ${formatCurrency(bestOffer.period.discountAmount)}`
    : "без переплат";
  const bestOfferDescription = bestOffer
    ? `${bestOffer.plan.name}: ${formatCurrency(getPeriodMonthlyPrice(bestOffer.period))} / мес при оплате на ${formatMonthsLabel(bestOffer.period.months)}`
    : "Гибкая оплата на удобный для вас срок.";
  const plansCount = orderedPlans.length || fallbackPlans.length;

  return (
    <div className="min-h-screen w-full bg-[linear-gradient(180deg,#f6f9ff_0%,#f8fafc_38%,#ffffff_100%)]">
      <div className="mx-auto w-full max-w-[var(--app-shell-max-width)] px-4 pb-10 pt-4 sm:px-5 lg:px-6 2xl:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            asChild
            variant="outline"
            className="h-10 w-fit rounded-xl border-slate-300 bg-white px-4 text-sm shadow-sm"
          >
            <Link href="/settings/profile">
              <ArrowLeft className="mr-2 h-4 w-4" />В профиль
            </Link>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 shadow-sm">
              <CreditCard className="h-4 w-4 text-blue-600" />
              <span className="min-w-0 truncate">
                Текущий тариф: {currentPlan}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl border-slate-300 bg-white px-3 text-xs shadow-sm"
              onClick={() => void handlePlansReload()}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Обновить
            </Button>
          </div>
        </div>

        <section className="mt-4 overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_32px_90px_-62px_rgba(15,23,42,0.48)]">
          <div className="grid min-[1180px]:grid-cols-[minmax(0,1fr)_360px]">
            <div className="app-hero-surface relative overflow-hidden p-4 text-white sm:p-5 2xl:p-6">
              <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.28)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.22)_1px,transparent_1px)] [background-size:28px_28px]" />

              <div className="relative max-w-4xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-900/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/95 backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5" />
                  Billing cockpit
                </div>

                <h1 className="mt-3 text-[1.65rem] font-semibold leading-tight tracking-tight sm:text-[1.95rem] min-[1450px]:text-[2.25rem]">
                  Управление тарифом и оплатой
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-50/90 min-[1450px]:text-[15px]">
                  Финансовый контур подписки: текущий доступ, срок лицензии,
                  выгода периода и переход к оплате собраны в одном рабочем
                  экране.
                </p>

                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div className="border-white/18 bg-white/12 rounded-[16px] border px-3 py-2.5 backdrop-blur">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-100">
                      Тариф
                    </div>
                    <div className="mt-1.5 truncate text-sm font-semibold text-white">
                      {currentPlan}
                    </div>
                  </div>
                  <div className="border-white/18 bg-white/12 rounded-[16px] border px-3 py-2.5 backdrop-blur">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-100">
                      Лицензия до
                    </div>
                    <div className="mt-1.5 truncate text-sm font-semibold text-white">
                      {licenseEndDate}
                    </div>
                  </div>
                  <div className="bg-emerald-300/16 rounded-[16px] border border-emerald-200/40 px-3 py-2.5 backdrop-blur">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-50">
                      Выгода
                    </div>
                    <div className="mt-1.5 truncate text-sm font-semibold text-white">
                      {bestOfferValue}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 bg-slate-950 p-4 text-white min-[1180px]:border-l min-[1180px]:border-t-0 2xl:p-5">
              <div className="flex h-full flex-col justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300">
                    <Wallet className="h-3.5 w-3.5 text-emerald-300" />
                    Payment desk
                  </div>

                  <div className="mt-3 rounded-[22px] border border-white/10 bg-white/[0.06] p-3">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">
                          Варианты
                        </div>
                        <div className="mt-1 text-2xl font-semibold tracking-tight">
                          {plansCount}
                        </div>
                      </div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-[16px] bg-blue-500/20 text-blue-200">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      {[
                        "Выбор периода",
                        "Расчет продления",
                        "Онлайн-оплата",
                      ].map((item, index) => (
                        <div
                          key={item}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/60 px-3 py-2 text-sm"
                        >
                          <span className="flex items-center gap-2 text-slate-200">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[11px] text-white">
                              {index + 1}
                            </span>
                            {item}
                          </span>
                          <Check className="h-4 w-4 text-emerald-300" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-[18px] border border-emerald-300/20 bg-emerald-400/10 px-3 py-2 text-sm leading-6 text-emerald-50">
                  Максимальная экономия:{" "}
                  <span className="font-semibold text-white">
                    {bestOfferValue}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-4 grid w-full gap-3 min-[1180px]:grid-cols-3">
          <SubscriptionStatusCard
            title="Текущий тариф"
            value={currentPlan}
            description="Все изменения подписки доступны сразу из этой страницы."
            icon={<Wallet className="h-4 w-4" />}
          />
          <SubscriptionStatusCard
            title="Лицензия активна до"
            value={licenseEndDate}
            description="При оплате новый срок будет добавлен к текущей дате окончания."
            icon={<CalendarClock className="h-4 w-4" />}
            accent="amber"
          />
          <SubscriptionStatusCard
            title="Максимальная выгода"
            value={bestOfferValue}
            description={bestOfferDescription}
            icon={<ShieldCheck className="h-4 w-4" />}
            accent={bestOffer ? "emerald" : "blue"}
          />
        </section>

        {plansError ? (
          <div className="mt-5 flex flex-col gap-3 rounded-[22px] border border-amber-200 bg-amber-50/90 px-4 py-3 shadow-[0_22px_52px_-46px_rgba(180,83,9,0.55)] sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-[860px] text-sm leading-6 text-amber-900">
              {isUsingFallbackPlans
                ? `${plansError} Сейчас показаны резервные тарифы.`
                : plansError}
            </div>

            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
              onClick={() => void handlePlansReload()}
            >
              Обновить тарифы
            </Button>
          </div>
        ) : null}

        <section className="mt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 shadow-sm">
                <TrendingDown className="h-3.5 w-3.5 text-emerald-600" />
                Тарифная матрица
              </div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                Выберите продуктовый контур
              </h2>
            </div>

            <div className="text-sm leading-6 text-slate-500 sm:max-w-md sm:text-right">
              {bestOfferDescription}
            </div>
          </div>

          <div className="mt-4 grid w-full grid-cols-1 gap-4 min-[1180px]:grid-cols-2 2xl:gap-5">
            {isLoadingPlans
              ? Array.from({ length: 2 }).map((_, index) => (
                  <TariffCardSkeleton key={index} />
                ))
              : orderedPlans.map((plan) => (
                  <TariffCard
                    key={plan.planCode}
                    plan={plan}
                    currentPlanName={currentPlan}
                    licenseStop={profileData?.LicenseDateStop}
                    checkoutPlanCode={checkoutPlanCode}
                    selectedMonths={selectedMonthsByPlan[plan.planCode]}
                    onSelectMonths={handlePeriodChange}
                    onCheckout={handleCheckout}
                  />
                ))}
          </div>
        </section>
      </div>
    </div>
  );
}
