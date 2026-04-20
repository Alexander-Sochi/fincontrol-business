"use client";

import { ReportHero, ReportPill } from "@/components/Reports/FintechReportChrome";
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
import type { SubscriptionPlan, SubscriptionPlanPeriod } from "@/types/subscription";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CreditCard,
  LayoutDashboard,
  LoaderCircle,
  Minus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

type ComparisonValue = string | false;

type ComparisonRow = {
  label: string;
  basic: ComparisonValue;
  marketplace: ComparisonValue;
};

type StatusCard = {
  title: string;
  value: string;
  description: string;
  icon: ReactNode;
  accent?: "default" | "amber" | "blue";
};

type PlanPresentation = {
  description: string;
  features: string[];
  featured?: boolean;
  icon: ReactNode;
};

const DEFAULT_PERIODS = [1, 3, 6, 12] as const;

const buildFallbackPeriods = (monthlyPrice: number): SubscriptionPlanPeriod[] =>
  DEFAULT_PERIODS.map((months) => ({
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
    description:
      "Подходит для компаний, которым нужен понятный ежедневный финансовый контроль.",
    features: [
      "Рабочий стол с ключевыми показателями",
      "Базовые финансовые отчеты",
      "Управление компанией и пользователями",
      "Безопасный доступ и стандартная поддержка",
    ],
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  marketplace: {
    description:
      "Для бизнеса, которому нужен доступ к отчетам по маркетплейсам и каналам продаж.",
    features: [
      "Все возможности тарифа «Базовый»",
      "Доступ к отчетам по маркетплейсам",
      "Аналитика по каналам продаж",
      "Контроль e-commerce направления",
      "Приоритет для роста онлайн-продаж",
    ],
    featured: true,
    icon: <ShoppingBag className="h-5 w-5" />,
  },
};

const comparisonRows: ComparisonRow[] = [
  {
    label: "Рабочий стол и основные метрики",
    basic: "Полный доступ",
    marketplace: "Полный доступ",
  },
  {
    label: "Финансовые отчеты",
    basic: "Базовый пакет",
    marketplace: "Расширенный пакет",
  },
  {
    label: "Отчеты по маркетплейсам",
    basic: false,
    marketplace: "Доступно",
  },
  {
    label: "Аналитика каналов продаж",
    basic: false,
    marketplace: "Доступно",
  },
  {
    label: "Пользователи и реквизиты компании",
    basic: "Включено",
    marketplace: "Включено",
  },
  {
    label: "Поддержка и сопровождение",
    basic: "Стандартная",
    marketplace: "Приоритетная",
  },
];

const faqItems = [
  {
    question: "Можно ли оплатить сразу на несколько месяцев?",
    answer:
      "Да. Страница готова к периодам на 1, 3, 6 и 12 месяцев. Итоговая сумма и возможные скидки приходят с backend.",
  },
  {
    question: "Что будет, если текущая лицензия еще активна?",
    answer:
      "Новый период должен добавляться к текущей дате окончания лицензии. На странице мы показываем предварительную дату продления, а итоговое решение остается за backend.",
  },
  {
    question: "Когда сменится тариф после оплаты?",
    answer:
      "После успешной оплаты выбранный тариф становится активным, а профиль обновляется на странице кабинета сразу после возврата из оплаты.",
  },
];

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

const formatMonthsLabel = (months: number) => `${months} ${getMonthWord(months)}`;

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

const getPlanPresentation = (plan: SubscriptionPlan): PlanPresentation =>
  planPresentationMap[plan.planCode] ?? {
    description: `Тариф ${plan.name} скоро будет дополнен подробным описанием.`,
    features: [
      "Параметры тарифа загружаются с backend",
      "Состав возможностей уточняется после подключения API",
    ],
    icon: <CreditCard className="h-5 w-5" />,
  };

const getSelectedPeriod = (
  plan: SubscriptionPlan,
  selectedMonths: number,
): SubscriptionPlanPeriod | null =>
  plan.periods.find((period) => period.months === selectedMonths) ??
  plan.periods[0] ??
  null;

const getOrderedPlans = (plans: SubscriptionPlan[]) => {
  const order = new Map([
    ["basic", 0],
    ["marketplace", 1],
  ]);

  return [...plans].sort((firstPlan, secondPlan) => {
    const firstOrder = order.get(firstPlan.planCode) ?? Number.MAX_SAFE_INTEGER;
    const secondOrder =
      order.get(secondPlan.planCode) ?? Number.MAX_SAFE_INTEGER;

    return firstOrder - secondOrder;
  });
};

const getPaymentStatusFeedback = (paymentStatus: string | null) => {
  if (paymentStatus === "fail") {
    return {
      title: "Оплата не завершена",
      description: "Платеж не подтвердился. Можно выбрать период и попробовать снова.",
      type: "error" as const,
    };
  }

  if (paymentStatus === "canceled") {
    return {
      title: "Оплата отменена",
      description: "Выбор тарифа сохранен, можно вернуться к оформлению позже.",
      type: "error" as const,
    };
  }

  if (paymentStatus === "success") {
    return {
      title: "Оплата подтверждена",
      description: "Переходим к обновленному профилю компании.",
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
        "Не удалось загрузить тарифы с backend.",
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
      icon: "bg-blue-50 text-blue-700",
    },
    amber: {
      wrap: "border-slate-200 bg-white/96",
      icon: "bg-amber-50 text-amber-700",
    },
    blue: {
      wrap: "border-blue-200 bg-[linear-gradient(180deg,rgba(239,246,255,0.98),rgba(255,255,255,0.98))]",
      icon: "bg-blue-100 text-blue-700",
    },
  }[accent];

  return (
    <div
      className={`rounded-[24px] border px-5 py-5 shadow-[0_22px_50px_-42px_rgba(15,23,42,0.24)] ${accentStyles.wrap}`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-[14px] ${accentStyles.icon}`}
        >
          {icon}
        </div>
        <div className="text-sm font-semibold text-slate-950">{title}</div>
      </div>
      <div className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
        {value}
      </div>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

function TariffCardSkeleton() {
  return (
    <div className="flex h-[640px] w-full max-w-[360px] flex-col rounded-[30px] border border-slate-200 bg-white p-7 shadow-[0_22px_50px_-42px_rgba(15,23,42,0.28)]">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-11 w-11 rounded-[16px]" />
      </div>

      <div className="mt-8">
        <Skeleton className="h-11 w-36" />
        <Skeleton className="mt-2 h-4 w-20" />
      </div>

      <div className="mt-6 rounded-[24px] border border-slate-200 p-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-3 h-6 w-32" />
        <Skeleton className="mt-2 h-4 w-40" />
        <Skeleton className="mt-4 h-4 w-52" />
      </div>

      <div className="mt-7 space-y-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-start gap-3">
            <Skeleton className="mt-0.5 h-5 w-5 rounded-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>

      <Skeleton className="mt-auto h-11 rounded-xl" />
    </div>
  );
}

function TariffCard({
  plan,
  selectedMonths,
  currentPlanName,
  licenseStop,
  checkoutPlanCode,
  onCheckout,
}: {
  plan: SubscriptionPlan;
  selectedMonths: number;
  currentPlanName: string;
  licenseStop?: string | null;
  checkoutPlanCode: string | null;
  onCheckout: (plan: SubscriptionPlan) => void;
}) {
  const presentation = getPlanPresentation(plan);
  const selectedPeriod = getSelectedPeriod(plan, selectedMonths);
  const isCurrentPlan =
    currentPlanName.trim().toLowerCase() === plan.name.trim().toLowerCase();
  const isPendingCheckout = checkoutPlanCode === plan.planCode;

  return (
    <article
      className={`flex min-h-[640px] w-full max-w-[360px] flex-col overflow-hidden rounded-[30px] border bg-white ${
        presentation.featured
          ? "border-blue-300 shadow-[0_32px_70px_-44px_rgba(59,130,246,0.32)]"
          : "border-slate-200 shadow-[0_22px_50px_-42px_rgba(15,23,42,0.28)]"
      }`}
    >
      {presentation.featured ? (
        <div className="bg-[linear-gradient(90deg,#2563eb_0%,#3b82f6_60%,#60a5fa_100%)] px-4 py-2 text-center text-[11px] font-semibold text-white">
          Выбирают чаще остальных
        </div>
      ) : (
        <div className="h-[40px]" />
      )}

      <div className="flex h-full flex-col px-6 pb-6 pt-5 sm:px-7 sm:pb-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {isCurrentPlan ? (
                <Badge className="rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-emerald-700">
                  Текущий тариф
                </Badge>
              ) : null}

              {selectedPeriod?.discountAmount ? (
                <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-blue-700">
                  Экономия {formatCurrency(selectedPeriod.discountAmount)}
                </Badge>
              ) : null}
            </div>

            <h2 className="mt-3 text-[1.7rem] font-semibold tracking-tight text-slate-950">
              {plan.name}
            </h2>
            <p className="mt-3 max-w-[280px] text-[14px] leading-6 text-slate-600">
              {presentation.description}
            </p>
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] ${
              presentation.featured
                ? "bg-blue-50 text-blue-700"
                : "bg-slate-900 text-white"
            }`}
          >
            {presentation.icon}
          </div>
        </div>

        <div className="mt-7">
          <div className="text-[2.55rem] font-semibold leading-none tracking-[-0.04em] text-slate-950">
            {formatCurrency(plan.monthlyPrice)}
          </div>
          <div className="mt-2 text-sm text-slate-500">в месяц</div>
        </div>

        <div className="mt-6 rounded-[24px] border border-slate-200 bg-slate-50/80 px-4 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Выбранный период
          </div>

          {selectedPeriod ? (
            <>
              <div className="mt-2 text-lg font-semibold text-slate-950">
                {formatMonthsLabel(selectedPeriod.months)}
              </div>
              <div className="mt-1 text-sm text-slate-600">
                Итого к оплате: {formatCurrency(selectedPeriod.totalAmount)}
              </div>
              <div className="mt-3 text-sm text-slate-500">
                Ожидаемая дата окончания:{" "}
                <span className="font-medium text-slate-700">
                  {getProjectedLicenseEndDate(licenseStop, selectedPeriod.months)}
                </span>
              </div>
            </>
          ) : (
            <div className="mt-2 text-sm text-slate-500">
              Для этого тарифа период пока недоступен.
            </div>
          )}
        </div>

        <div className="mt-7 space-y-3">
          {presentation.features.map((feature) => (
            <div key={feature} className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  presentation.featured
                    ? "bg-blue-50 text-blue-700"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
              </div>
              <span className="text-[14px] leading-6 text-slate-700">
                {feature}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-auto border-t border-slate-200 pt-6">
          <Button
            type="button"
            className={`h-11 w-full rounded-xl px-5 text-sm ${
              presentation.featured ? "bg-blue-600 text-white hover:bg-blue-700" : ""
            }`}
            disabled={!selectedPeriod || isPendingCheckout}
            onClick={() => onCheckout(plan)}
          >
            {isPendingCheckout ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Переходим к оплате
              </>
            ) : selectedPeriod ? (
              `Оплатить на ${formatMonthsLabel(selectedPeriod.months)}`
            ) : (
              "Период недоступен"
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
  const [selectedMonths, setSelectedMonths] = useState<number>(1);
  const [checkoutPlanCode, setCheckoutPlanCode] = useState<string | null>(null);

  const currentPlan = profileData?.LicenseTypeName || "Тариф не выбран";
  const licenseEndDate = formatLicenseDate(profileData?.LicenseDateStop);

  const orderedPlans = useMemo(() => getOrderedPlans(plans), [plans]);

  const availableMonths = useMemo(() => {
    const months = new Set<number>();

    orderedPlans.forEach((plan) => {
      plan.periods.forEach((period) => {
        months.add(period.months);
      });
    });

    return [...months].sort((firstMonth, secondMonth) => firstMonth - secondMonth);
  }, [orderedPlans]);

  const periodOptions = availableMonths.length
    ? availableMonths
    : [...DEFAULT_PERIODS];
  const resolvedSelectedMonths = availableMonths.includes(selectedMonths)
    ? selectedMonths
    : availableMonths[0] ?? selectedMonths;

  useEffect(() => {
    let isMounted = true;

    const loadPlans = async () => {
      setIsLoadingPlans(true);

      const nextState = await loadPlansWithFallback();

      if (!isMounted) {
        return;
      }

      setPlans(nextState.plans);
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
    const paymentStatus = searchParams.get("payment");
    const feedback = getPaymentStatusFeedback(paymentStatus);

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

    const nextUrl = nextParams.size
      ? `${pathname}?${nextParams.toString()}`
      : pathname;

    router.replace(nextUrl);
  }, [pathname, router, searchParams]);

  const handlePlansReload = async () => {
    setIsLoadingPlans(true);

    const nextState = await loadPlansWithFallback();

    setPlans(nextState.plans);
    setIsUsingFallbackPlans(nextState.isFallback);
    setPlansError(nextState.errorMessage);
    setIsLoadingPlans(false);

    if (!nextState.errorMessage) {
      toast.success("Тарифы обновлены", {
        id: "subscription-plans-reload",
        description: "Подтянули актуальные цены и доступные периоды оплаты.",
      });
    }
  };

  const handleCheckout = async (plan: SubscriptionPlan) => {
    const selectedPeriod = getSelectedPeriod(plan, resolvedSelectedMonths);

    if (!selectedPeriod) {
      toast.error("Период недоступен", {
        id: `subscription-checkout-${plan.planCode}`,
        description: "Для этого тарифа backend пока не вернул нужный период оплаты.",
      });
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

  return (
    <div className="min-h-screen w-full bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)]">
      <div className="w-full px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex w-full items-center justify-start">
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-xl border-slate-300 px-4 text-sm"
          >
            <Link href="/settings/profile">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Назад в профиль
            </Link>
          </Button>
        </div>
      </div>

      <div className="w-full px-4 pt-6 sm:px-6 lg:px-8">
        <ReportHero
          eyebrow="Управление тарифом"
          title="Выберите тариф и период оплаты"
          description="Фронт готов к backend-контракту с периодами на несколько месяцев: цены, суммы и скидки приходят с API, а кнопка сразу ведет в checkout."
          pills={
            <>
              <ReportPill
                icon={<CreditCard className="h-4 w-4" />}
                label={`Текущий тариф: ${currentPlan}`}
              />
              <ReportPill
                icon={<Sparkles className="h-4 w-4" />}
                label={`${periodOptions.length} периода оплаты`}
                accent="blue"
              />
            </>
          }
        />
      </div>

      <section className="w-full px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        <div className="w-full rounded-[34px] border border-slate-200/80 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.06),_transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.96))] p-4 shadow-[0_30px_80px_-56px_rgba(15,23,42,0.28)] sm:p-6 lg:p-8">
          <div className="grid w-full gap-4 xl:grid-cols-3">
            <SubscriptionStatusCard
              title="Текущий тариф"
              value={currentPlan}
              description="Сравните варианты и выберите более подходящий тариф прямо с этой страницы."
              icon={<CreditCard className="h-4 w-4" />}
            />
            <SubscriptionStatusCard
              title="Лицензия активна до"
              value={licenseEndDate}
              description="Если лицензия еще активна, backend должен продлить ее от текущей даты окончания."
              icon={<CalendarClock className="h-4 w-4" />}
              accent="amber"
            />
            <SubscriptionStatusCard
              title="Выбранный период"
              value={formatMonthsLabel(resolvedSelectedMonths)}
              description={`Предварительная дата продления: ${getProjectedLicenseEndDate(
                profileData?.LicenseDateStop,
                resolvedSelectedMonths,
              )}`}
              icon={<ShieldCheck className="h-4 w-4" />}
              accent="blue"
            />
          </div>

          <div className="mt-8 rounded-[30px] border border-slate-200 bg-white/90 p-5 shadow-[0_24px_60px_-44px_rgba(15,23,42,0.2)] sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-[720px]">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Период оплаты
                </div>
                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">
                  Выберите срок лицензии
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Итоговые суммы и доступные периоды приходят с backend. Фронт только
                  отображает полученные значения и передает в checkout пару `planCode + months`.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {periodOptions.map((months) => {
                  const isSelected = resolvedSelectedMonths === months;

                  return (
                    <Button
                      key={months}
                      type="button"
                      variant={isSelected ? "default" : "outline"}
                      className={`h-11 rounded-2xl px-4 ${
                        isSelected
                          ? "bg-slate-900 text-white hover:bg-slate-800"
                          : "border-slate-300 bg-white"
                      }`}
                      onClick={() => setSelectedMonths(months)}
                    >
                      {formatMonthsLabel(months)}
                    </Button>
                  );
                })}
              </div>
            </div>

            {plansError ? (
              <div className="mt-5 flex flex-col gap-3 rounded-[24px] border border-amber-200 bg-amber-50/80 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-[760px] text-sm leading-6 text-amber-900">
                  {isUsingFallbackPlans
                    ? `${plansError} Пока показываем резервные цены из фронта без скидок. Как только backend отдаст тарифную сетку, суммы подтянутся автоматически.`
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
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-6 xl:gap-7">
            {isLoadingPlans
              ? Array.from({ length: 2 }).map((_, index) => (
                  <TariffCardSkeleton key={index} />
                ))
              : orderedPlans.map((plan) => (
                  <TariffCard
                    key={plan.planCode}
                    plan={plan}
                    selectedMonths={resolvedSelectedMonths}
                    currentPlanName={currentPlan}
                    licenseStop={profileData?.LicenseDateStop}
                    checkoutPlanCode={checkoutPlanCode}
                    onCheckout={handleCheckout}
                  />
                ))}
          </div>

          <div className="mt-12 w-full overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_26px_70px_-46px_rgba(15,23,42,0.24)]">
            <div className="border-b border-slate-200 bg-[linear-gradient(180deg,rgba(248,250,252,0.95),rgba(255,255,255,0.98))] px-5 py-5 sm:px-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-600">
                Сравнение тарифов
              </div>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">
                Все возможности в одном сравнении
              </h2>
              <p className="mt-2 max-w-[720px] text-sm leading-6 text-slate-600">
                Таблица остается статичной по возможностям, а цены и периоды теперь готовы приходить с backend отдельно.
              </p>
            </div>

            <div className="overflow-x-auto px-3 py-3 sm:px-4 sm:py-4">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(120px,0.8fr)_minmax(120px,0.9fr)] gap-2 rounded-[22px] bg-slate-50/90 px-4 py-3 text-sm font-semibold text-slate-700">
                  <div>Функция</div>
                  <div className="text-center">Базовый</div>
                  <div className="text-center text-blue-700">Маркетплейс</div>
                </div>

                <div className="mt-2 space-y-2">
                  {comparisonRows.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-[minmax(0,1.4fr)_minmax(120px,0.8fr)_minmax(120px,0.9fr)] items-center gap-2 rounded-[22px] border border-slate-200 bg-white px-4 py-4"
                    >
                      <div className="pr-2 text-sm leading-6 text-slate-700">
                        {row.label}
                      </div>

                      <div className="flex items-center justify-center text-center text-sm font-medium text-slate-600">
                        {row.basic === false ? (
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <Minus className="h-4 w-4" />
                          </span>
                        ) : (
                          row.basic
                        )}
                      </div>

                      <div className="flex items-center justify-center text-center text-sm font-medium text-blue-700">
                        {row.marketplace === false ? (
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <Minus className="h-4 w-4" />
                          </span>
                        ) : (
                          row.marketplace
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 w-full">
            <div className="max-w-[720px]">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                FAQ
              </div>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">
                Частые вопросы по подписке
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Добавили ответы именно под новый поток с выбором периода оплаты и checkout через backend.
              </p>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {faqItems.map((item) => (
                <div
                  key={item.question}
                  className="rounded-[24px] border border-slate-200 bg-white/95 px-5 py-5 shadow-[0_20px_45px_-40px_rgba(15,23,42,0.22)]"
                >
                  <div className="text-lg font-semibold tracking-tight text-slate-950">
                    {item.question}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
