"use client";

import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createSubscriptionCheckout,
  fetchSubscriptionPlans,
  getApiErrorMessage,
} from "@/lib/subscription";
import { formatCurrency } from "@/lib/utils";
import { useStore } from "@/store/store";
import type {
  SubscriptionPlan,
  SubscriptionPlanPeriod,
} from "@/types/subscription";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CreditCard,
  LayoutDashboard,
  LoaderCircle,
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
      wrap: "border-slate-200 bg-white/96",
      icon: "bg-slate-100 text-slate-700",
    },
    amber: {
      wrap: "border-amber-200 bg-amber-50/80",
      icon: "bg-amber-100 text-amber-700",
    },
    blue: {
      wrap: "border-blue-200 bg-[linear-gradient(180deg,rgba(239,246,255,0.98),rgba(255,255,255,0.98))]",
      icon: "bg-blue-100 text-blue-700",
    },
    emerald: {
      wrap: "border-emerald-200 bg-emerald-50/80",
      icon: "bg-emerald-100 text-emerald-700",
    },
  }[accent];

  return (
    <div
      className={`rounded-[18px] border px-4 py-4 shadow-[0_18px_42px_-36px_rgba(15,23,42,0.24)] lg:px-5 ${accentStyles.wrap}`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentStyles.icon}`}
        >
          {icon}
        </div>
        <div className="text-sm font-semibold text-slate-950">{title}</div>
      </div>

      <div className="mt-3 text-lg font-semibold text-slate-950">{value}</div>
      <p className="mt-1.5 text-xs leading-5 text-slate-600 lg:text-sm">
        {description}
      </p>
    </div>
  );
}

function TariffCardSkeleton() {
  return (
    <div className="flex min-h-[560px] w-full min-w-0 flex-col rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_18px_44px_-38px_rgba(15,23,42,0.28)] lg:min-h-[620px] xl:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-11 w-11 rounded-[16px]" />
      </div>

      <div className="mt-4">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="mt-2 h-4 w-28" />
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[66px] rounded-[18px]" />
        ))}
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-start gap-3">
            <Skeleton className="mt-0.5 h-4 w-4 rounded-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>

      <Skeleton className="mt-auto h-10 rounded-xl" />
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
      icon: "bg-slate-900 text-white",
      period: "border-slate-200 hover:border-slate-300 hover:bg-slate-50/80",
      periodActive:
        "border-slate-900 bg-slate-900 text-white shadow-[0_24px_40px_-28px_rgba(15,23,42,0.45)]",
      featuredWrap:
        "border-slate-200 shadow-[0_22px_50px_-42px_rgba(15,23,42,0.28)]",
      panel: "border-slate-200 bg-slate-50/80",
      button: "bg-slate-900 text-white hover:bg-slate-800",
      support: "bg-slate-100 text-slate-700",
    },
    emerald: {
      badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
      icon: "bg-emerald-100 text-emerald-700",
      period:
        "border-emerald-100 hover:border-emerald-300 hover:bg-emerald-50/70",
      periodActive:
        "border-emerald-500 bg-emerald-500 text-white shadow-[0_24px_40px_-28px_rgba(16,185,129,0.45)]",
      featuredWrap:
        "border-emerald-200 shadow-[0_26px_60px_-44px_rgba(16,185,129,0.28)]",
      panel: "border-emerald-100 bg-emerald-50/70",
      button: "bg-emerald-600 text-white hover:bg-emerald-700",
      support: "bg-emerald-100 text-emerald-700",
    },
    blue: {
      badge: "border-blue-200 bg-blue-50 text-blue-700",
      icon: "bg-blue-100 text-blue-700",
      period: "border-blue-100 hover:border-blue-300 hover:bg-blue-50/70",
      periodActive:
        "border-blue-600 bg-blue-600 text-white shadow-[0_24px_40px_-28px_rgba(37,99,235,0.5)]",
      featuredWrap:
        "border-blue-300 shadow-[0_32px_70px_-44px_rgba(59,130,246,0.32)]",
      panel: "border-blue-100 bg-blue-50/70",
      button: "bg-blue-600 text-white hover:bg-blue-700",
      support: "bg-blue-100 text-blue-700",
    },
  }[presentation.accent];

  return (
    <article
      className={`flex w-full min-w-0 flex-col overflow-hidden rounded-[24px] border bg-white lg:min-h-[620px] 2xl:min-h-[660px] ${accentStyles.featuredWrap}`}
    >
      {presentation.featured ? (
        <div className="bg-[linear-gradient(90deg,#2563eb_0%,#3b82f6_60%,#60a5fa_100%)] px-4 py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
          Лучшее предложение
        </div>
      ) : (
        <div className="h-[29px]" />
      )}

      <div className="flex h-full flex-col px-4 pb-4 pt-4 sm:px-5 sm:pb-5 2xl:px-6 2xl:pb-6">
        <div className="flex items-start justify-between gap-3 lg:min-h-[112px] 2xl:min-h-[126px]">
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

            <h2 className="mt-2 text-[1.45rem] font-semibold text-slate-950 2xl:text-[1.6rem]">
              {plan.name}
            </h2>
            <p className="mt-2 max-w-none text-[13px] leading-5 text-slate-600 2xl:text-sm 2xl:leading-6">
              {presentation.description}
            </p>
          </div>

          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${accentStyles.icon}`}
          >
            {presentation.icon}
          </div>
        </div>

        <div className="mt-3 lg:min-h-[54px]">
          <div className="text-[1.85rem] font-semibold leading-none tracking-normal text-slate-950 2xl:text-[2rem]">
            {formatCurrency(selectedMonthlyPrice)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 2xl:text-sm">
            {isFreePlan
              ? "без оплаты"
              : selectedPeriod
                ? `${formatMonthsLabel(selectedPeriod.months)} · ${formatCurrency(selectedPeriod.totalAmount)}`
                : "в месяц"}
          </div>
        </div>

        {monthlySavings > 0 && selectedPeriod ? (
          <div
            className={`mt-3 rounded-[18px] border px-3 py-2.5 ${accentStyles.panel}`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-950 2xl:text-sm">
              <TrendingDown className="h-4 w-4" />
              Чем дольше срок, тем дешевле месяц
            </div>
            <div className="mt-1.5 text-xs leading-5 text-slate-600 2xl:text-sm 2xl:leading-6">
              При оплате на {formatMonthsLabel(selectedPeriod.months)} стоимость
              месяца ниже на{" "}
              <span className="font-semibold text-slate-900">
                {formatCurrency(monthlySavings)}
              </span>
              .
            </div>
          </div>
        ) : null}

        <div className="mt-3">
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Выберите срок оплаты
          </div>

          <div className="mt-2 grid gap-2 md:grid-cols-2">
            {plan.periods.map((period) => {
              const isSelected = selectedPeriod?.months === period.months;
              const isBestDeal =
                bestPeriod?.months === period.months &&
                period.discountAmount > 0;
              const periodMonthlyPrice = getPeriodMonthlyPrice(period);

              return (
                <button
                  key={period.months}
                  type="button"
                  className={`min-h-[58px] w-full rounded-[18px] border px-3 py-2.5 text-left transition ${
                    isSelected ? accentStyles.periodActive : accentStyles.period
                  }`}
                  onClick={() => onSelectMonths(plan.planCode, period.months)}
                >
                  <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-1">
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
                        className={`mt-1 whitespace-nowrap text-[11px] leading-4 ${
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
                </button>
              );
            })}
          </div>
        </div>

        {selectedPeriod ? (
          <div className="mt-3 rounded-[18px] border border-slate-200 bg-slate-50/80 px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              После оплаты
            </div>
            <div className="mt-1 text-xs leading-5 text-slate-700 2xl:text-sm 2xl:leading-6">
              Лицензия будет активна до{" "}
              <span className="font-semibold text-slate-950">
                {getProjectedLicenseEndDate(licenseStop, selectedPeriod.months)}
              </span>
              .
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

        <div className="mt-auto border-t border-slate-200 pt-3">
          <Button
            type="button"
            className={`h-10 w-full rounded-xl px-5 text-sm ${accentStyles.button}`}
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
              `Оплатить ${formatCurrency(selectedPeriod?.totalAmount ?? 0)}`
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

  return (
    <div className="min-h-screen w-full bg-[linear-gradient(180deg,#f8fbff_0%,#eef6ff_24%,#ffffff_100%)]">
      <div className="w-full px-4 pt-4 sm:px-5 lg:px-6 2xl:px-8">
        <div className="flex w-full items-center justify-start">
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-xl border-slate-300 bg-white px-4 text-sm"
          >
            <Link href="/settings/profile">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Назад в профиль
            </Link>
          </Button>
        </div>
      </div>

      <div className="w-full px-4 pt-4 sm:px-5 lg:px-6 2xl:px-8">
        <ReportHero
          eyebrow="Подписка"
          title="Выберите тариф и срок оплаты"
          description="Чем длиннее период, тем ниже стоимость месяца. Выберите подходящий тариф и сразу переходите к оплате."
          pills={
            <>
              <ReportPill
                icon={<CreditCard className="h-4 w-4" />}
                label={`Текущий тариф: ${currentPlan}`}
              />
              <ReportPill
                icon={<TrendingDown className="h-4 w-4" />}
                label={`Экономия ${bestOfferValue}`}
                accent="emerald"
              />
              <ReportPill
                icon={<Sparkles className="h-4 w-4" />}
                label={`${orderedPlans.length || fallbackPlans.length} варианта подключения`}
                accent="blue"
              />
            </>
          }
        />
      </div>

      <section className="w-full px-4 pb-8 pt-5 sm:px-5 lg:px-6 2xl:px-8">
        <div className="w-full">
          <div className="grid w-full gap-3 min-[1180px]:grid-cols-3">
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
          </div>

          {plansError ? (
            <div className="mt-5 flex flex-col gap-3 rounded-[18px] border border-amber-200 bg-amber-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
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

          <div className="mt-5 grid w-full grid-cols-1 gap-4 min-[1180px]:grid-cols-2 2xl:gap-5">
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
        </div>
      </section>
    </div>
  );
}
