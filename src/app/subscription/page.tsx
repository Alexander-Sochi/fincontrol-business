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
    <div className="flex min-h-[560px] w-full min-w-0 flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-3">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-64 max-w-full" />
          <Skeleton className="h-4 w-52 max-w-full" />
        </div>
        <Skeleton className="h-11 w-11 rounded-lg" />
      </div>

      <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-3 h-10 w-44" />
          </div>
          <div className="text-right">
            <Skeleton className="ml-auto h-4 w-20" />
            <Skeleton className="mt-3 h-6 w-28" />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <Skeleton className="h-5 w-24" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[68px] rounded-lg" />
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[62px] rounded-lg" />
        ))}
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <Skeleton className="h-5 w-24" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-start gap-2">
              <Skeleton className="mt-0.5 h-4 w-4 rounded-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      </div>

      <Skeleton className="mt-auto h-11 rounded-lg" />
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
  const hasDiscountedPeriods = plan.periods.some(
    (period) => getMonthlySavings(plan, period) > 0,
  );
  const priceHintText =
    monthlySavings > 0 && selectedPeriod
      ? `Минус ${formatCurrency(monthlySavings)} в месяц при оплате на ${formatMonthsLabel(selectedPeriod.months)}`
      : isFreePlan
        ? "Бесплатный доступ без оплаты"
        : hasDiscountedPeriods
          ? "Выберите более долгий срок, чтобы увидеть скидку"
          : "Помесячная цена без скрытых доплат";
  const accentStyles = {
    slate: {
      card: "hover:border-slate-300 hover:shadow-[0_18px_50px_-38px_rgba(15,23,42,0.35)]",
      eyebrow: "text-slate-600",
      icon: "bg-slate-950 text-white",
      pricePanel: "border-slate-200 bg-slate-950 text-white",
      priceMuted: "text-slate-300",
      totalBox: "border-white/10 bg-white/10 text-white",
      period:
        "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
      periodActive:
        "border-slate-950 bg-slate-950 text-white shadow-[0_14px_36px_-28px_rgba(15,23,42,0.8)]",
      button: "bg-slate-950 text-white hover:bg-slate-800",
      support: "bg-slate-100 text-slate-700",
      summary: "border-slate-200 bg-slate-50",
      check: "bg-slate-100 text-slate-700",
    },
    emerald: {
      card: "hover:border-emerald-200 hover:shadow-[0_18px_50px_-38px_rgba(16,185,129,0.42)]",
      eyebrow: "text-emerald-700",
      icon: "bg-emerald-100 text-emerald-700",
      pricePanel:
        "border-emerald-100 bg-[linear-gradient(135deg,#064e3b_0%,#0f766e_100%)] text-white",
      priceMuted: "text-emerald-100/80",
      totalBox: "border-white/10 bg-white/10 text-white",
      period:
        "border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/60",
      periodActive:
        "border-emerald-600 bg-emerald-600 text-white shadow-[0_14px_36px_-28px_rgba(16,185,129,0.85)]",
      button: "bg-emerald-600 text-white hover:bg-emerald-700",
      support: "bg-emerald-100 text-emerald-700",
      summary: "border-emerald-100 bg-emerald-50/70",
      check: "bg-emerald-50 text-emerald-700",
    },
    blue: {
      card: "border-blue-200 ring-1 ring-blue-100 hover:border-blue-300 hover:shadow-[0_18px_54px_-38px_rgba(37,99,235,0.42)]",
      eyebrow: "text-blue-700",
      icon: "bg-blue-100 text-blue-700",
      pricePanel:
        "border-blue-100 bg-[linear-gradient(135deg,#172554_0%,#2563eb_100%)] text-white",
      priceMuted: "text-blue-100/80",
      totalBox: "border-white/10 bg-white/10 text-white",
      period:
        "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/60",
      periodActive:
        "border-blue-600 bg-blue-600 text-white shadow-[0_14px_36px_-28px_rgba(37,99,235,0.85)]",
      button: "bg-blue-600 text-white hover:bg-blue-700",
      support: "bg-blue-100 text-blue-700",
      summary: "border-blue-100 bg-blue-50/70",
      check: "bg-blue-50 text-blue-700",
    },
  }[presentation.accent];

  return (
    <article
      className={cn(
        "group relative flex w-full min-w-0 flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition duration-300",
        accentStyles.card,
      )}
    >
      {presentation.featured ? (
        <div className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700 shadow-sm">
          <Sparkles className="h-3.5 w-3.5" />
          Лучший выбор
        </div>
      ) : null}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 pr-24 sm:pr-0">
          <div
            className={cn(
              "inline-flex items-center gap-2 text-sm font-semibold",
              accentStyles.eyebrow,
            )}
          >
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                accentStyles.icon,
              )}
            >
              {presentation.icon}
            </span>
            {presentation.eyebrow}
          </div>

          <h2 className="mt-4 text-2xl font-semibold leading-tight text-slate-950">
            {plan.name}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
            {presentation.description}
          </p>
        </div>

        {isCurrentPlan ? (
          <Badge className="hidden shrink-0 rounded-md border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 sm:inline-flex">
            Текущий
          </Badge>
        ) : null}
      </div>

      {isCurrentPlan ? (
        <Badge className="mt-4 w-fit rounded-md border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 sm:hidden">
          Текущий тариф
        </Badge>
      ) : null}
      <div
        className={cn(
          "mt-6 rounded-lg border p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]",
          accentStyles.pricePanel,
        )}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className={cn("text-sm font-medium", accentStyles.priceMuted)}>
              Цена за месяц
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-4xl font-semibold leading-none text-white">
                {formatCurrency(selectedMonthlyPrice)}
              </span>
              <span
                className={cn("text-sm font-medium", accentStyles.priceMuted)}
              >
                / мес
              </span>
            </div>
          </div>

          <div
            className={cn(
              "min-w-[148px] rounded-md border px-3 py-2 sm:text-right",
              accentStyles.totalBox,
            )}
          >
            <div className={cn("text-xs font-medium", accentStyles.priceMuted)}>
              К оплате
            </div>
            <div className="mt-1 text-base font-semibold">
              {isFreePlan
                ? "без оплаты"
                : selectedPeriod
                  ? formatCurrency(selectedPeriod.totalAmount)
                  : "в месяц"}
            </div>
          </div>
        </div>

        <div
          className={cn(
            "mt-4 flex min-h-10 w-fit max-w-full items-center gap-2 rounded-md border px-3 py-2 text-sm",
            monthlySavings > 0 && selectedPeriod
              ? "border-white/10 bg-white/10 text-white"
              : "border-white/10 bg-white/[0.07] text-white/75",
          )}
        >
          <TrendingDown className="h-4 w-4 shrink-0" />
          <span className="min-w-0">{priceHintText}</span>
        </div>
      </div>

      <div className="mt-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="text-sm font-semibold text-slate-950">
            Срок оплаты
          </div>
          <div className="text-xs text-slate-500">
            Итог пересчитывается сразу
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {plan.periods.map((period) => {
            const isSelected = selectedPeriod?.months === period.months;
            const isBestDeal =
              bestPeriod?.months === period.months && period.discountAmount > 0;
            const periodMonthlyPrice = getPeriodMonthlyPrice(period);

            return (
              <button
                key={period.months}
                type="button"
                aria-pressed={isSelected}
                className={cn(
                  "min-h-[68px] w-full rounded-lg border px-3 py-3 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2",
                  isSelected ? accentStyles.periodActive : accentStyles.period,
                )}
                onClick={() => onSelectMonths(plan.planCode, period.months)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold leading-5">
                        {formatMonthsLabel(period.months)}
                      </span>
                      {isBestDeal ? (
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 text-[11px] font-medium",
                            isSelected
                              ? "bg-white/15 text-white"
                              : accentStyles.support,
                          )}
                        >
                          выгодно
                        </span>
                      ) : null}
                    </div>
                    <div
                      className={cn(
                        "mt-1 text-xs",
                        isSelected ? "text-white/75" : "text-slate-500",
                      )}
                    >
                      {formatCurrency(periodMonthlyPrice)} / мес
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="whitespace-nowrap text-sm font-semibold">
                      {formatCurrency(period.totalAmount)}
                    </div>
                    {period.discountAmount > 0 ? (
                      <div
                        className={cn(
                          "mt-1 whitespace-nowrap text-xs",
                          isSelected ? "text-white/75" : "text-emerald-600",
                        )}
                      >
                        -{formatCurrency(period.discountAmount)}
                      </div>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedPeriod ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <div
            className={cn(
              "rounded-lg border px-3 py-2.5",
              accentStyles.summary,
            )}
          >
            <div className="text-xs text-slate-500">Срок</div>
            <div className="mt-1 text-sm font-semibold text-slate-950">
              {formatMonthsLabel(selectedPeriod.months)}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <div className="text-xs text-slate-500">Активно до</div>
            <div className="mt-1 text-sm font-semibold text-slate-950">
              {getProjectedLicenseEndDate(licenseStop, selectedPeriod.months)}
            </div>
          </div>

          <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2.5">
            <div className="text-xs text-emerald-700">Экономия</div>
            <div className="mt-1 text-sm font-semibold text-emerald-700">
              {formatCurrency(selectedPeriod.discountAmount)}
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="text-sm font-semibold text-slate-950">Включено</div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {presentation.features.map((feature) => (
            <div key={feature} className="flex items-start gap-2">
              <span
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                  accentStyles.check,
                )}
              >
                <Check className="h-3 w-3" />
              </span>
              <span className="text-sm leading-5 text-slate-700">
                {feature}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-auto pt-5">
        <Button
          type="button"
          className={cn(
            "h-11 w-full rounded-lg px-5 text-sm font-semibold shadow-[0_16px_36px_-28px_rgba(15,23,42,0.7)]",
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
