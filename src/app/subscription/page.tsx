"use client";

import { ReportHero, ReportPill } from "@/components/Reports/FintechReportChrome";
import { Button } from "@/components/ui/button";
import { useStore } from "@/store/store";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CreditCard,
  LayoutDashboard,
  Minus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type Plan = {
  name: string;
  price: string;
  description: string;
  features: string[];
  buttonLabel: string;
  featured?: boolean;
  icon: ReactNode;
};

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

const plans: Plan[] = [
  {
    name: "Базовый",
    price: "1 990 ₽",
    description:
      "Подходит для компаний, которым нужен понятный ежедневный финансовый контроль.",
    features: [
      "Рабочий стол с ключевыми показателями",
      "Базовые финансовые отчеты",
      "Управление компанией и пользователями",
      "Безопасный доступ и стандартная поддержка",
    ],
    buttonLabel: "Выбрать тариф «Базовый»",
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  {
    name: "Маркетплейс",
    price: "3 990 ₽",
    description:
      "Для бизнеса, которому нужен доступ к отчетам по маркетплейсам и каналам продаж.",
    features: [
      "Все возможности тарифа «Базовый»",
      "Доступ к отчетам по маркетплейсам",
      "Аналитика по каналам продаж",
      "Контроль e-commerce направления",
      "Приоритет для роста онлайн-продаж",
    ],
    buttonLabel: "Выбрать тариф «Маркетплейс»",
    featured: true,
    icon: <ShoppingBag className="h-5 w-5" />,
  },
];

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
    question: "Когда активируется новый тариф?",
    answer:
      "После выбора тарифа можно сразу перейти к подключению. Обычно доступ к новому набору функций открывается без сложного переходного процесса.",
  },
  {
    question: "Можно ли перейти на Маркетплейс позже?",
    answer:
      "Да. Сначала можно работать на Базовом тарифе, а затем перейти на Маркетплейс по мере роста бизнеса.",
  },
  {
    question: "Что меняется при выборе Маркетплейса?",
    answer:
      "Остаются все возможности Базового тарифа и добавляется доступ к отчетам по маркетплейсам и аналитике по каналам продаж.",
  },
];

const formatLicenseDate = (value?: string | null) => {
  if (!value) {
    return "Не указано";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Не указано";
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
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

function TariffCard({ plan }: { plan: Plan }) {
  return (
    <article
      className={`flex h-[610px] w-full max-w-[360px] flex-col overflow-hidden rounded-[30px] border bg-white ${
        plan.featured
          ? "border-blue-300 shadow-[0_32px_70px_-44px_rgba(59,130,246,0.32)]"
          : "border-slate-200 shadow-[0_22px_50px_-42px_rgba(15,23,42,0.28)]"
      }`}
    >
      {plan.featured ? (
        <div className="bg-[linear-gradient(90deg,#2563eb_0%,#3b82f6_60%,#60a5fa_100%)] px-4 py-2 text-center text-[11px] font-semibold text-white">
          Выбирают чаще остальных
        </div>
      ) : (
        <div className="h-[40px]" />
      )}

      <div className="flex h-full flex-col px-6 pb-6 pt-5 sm:px-7 sm:pb-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[1.7rem] font-semibold tracking-tight text-slate-950">
              {plan.name}
            </h2>
            <p className="mt-3 max-w-[280px] text-[14px] leading-6 text-slate-600">
              {plan.description}
            </p>
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] ${
              plan.featured
                ? "bg-blue-50 text-blue-700"
                : "bg-slate-900 text-white"
            }`}
          >
            {plan.icon}
          </div>
        </div>

        <div className="mt-7">
          <div className="text-[2.55rem] font-semibold leading-none tracking-[-0.04em] text-slate-950">
            {plan.price}
          </div>
          <div className="mt-2 text-sm text-slate-500">в месяц</div>
        </div>

        <div className="mt-7 space-y-3">
          {plan.features.map((feature) => (
            <div key={feature} className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  plan.featured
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
            className={`h-11 w-full rounded-xl px-5 text-sm ${
              plan.featured ? "bg-blue-600 text-white hover:bg-blue-700" : ""
            }`}
          >
            {plan.buttonLabel}
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function SubscriptionPage() {
  const profileData = useStore((store) => store.profileData);
  const currentPlan = profileData?.LicenseTypeName || "Тариф не выбран";
  const licenseEndDate = formatLicenseDate(profileData?.LicenseDateStop);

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
          title="Выберите тариф для вашей компании"
          description="Сравните тарифы и выберите вариант, который лучше подходит под текущие задачи бизнеса."
          pills={
            <>
              <ReportPill
                icon={<CreditCard className="h-4 w-4" />}
                label={`Текущий тариф: ${currentPlan}`}
              />
              <ReportPill
                icon={<Sparkles className="h-4 w-4" />}
                label="2 варианта подключения"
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
              description="Можно сравнить варианты и перейти на более подходящий тариф прямо с этой страницы."
              icon={<CreditCard className="h-4 w-4" />}
            />
            <SubscriptionStatusCard
              title="Следующее продление"
              value={licenseEndDate}
              description="Удобно видеть дату действия лицензии рядом с тарифами, чтобы принимать решение без переходов по разделам."
              icon={<CalendarClock className="h-4 w-4" />}
              accent="amber"
            />
            <SubscriptionStatusCard
              title="Как сменится доступ"
              value="Без потери базовых функций"
              description="При переходе на Маркетплейс базовые возможности сохраняются, а доступ к отчетам по маркетплейсам добавляется сверху."
              icon={<ShieldCheck className="h-4 w-4" />}
              accent="blue"
            />
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-6 xl:gap-7">
            {plans.map((plan) => (
              <TariffCard key={plan.name} plan={plan} />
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
                Короткая таблица помогает быстро увидеть, в чем разница между тарифами и когда стоит переходить на Маркетплейс.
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
                Частые вопросы по выбору тарифа
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Закрыли самые частые вопросы прямо на странице, чтобы выбор тарифа выглядел завершенным и понятным.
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
