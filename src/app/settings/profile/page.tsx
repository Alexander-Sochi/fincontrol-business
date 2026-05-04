"use client";

import { useEffect } from "react";

import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import ProfileForm from "@/components/Forms/ProfileForm/ProfileForm";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { useStore } from "@/store/store";
import {
  BookMarkedIcon,
  Building2,
  CalendarClock,
  CreditCard,
  KeyRound,
  Mail,
  MoveRightIcon,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import TariffTable from "./TariffTable/TariffTable";

const formatProfileDate = (value?: string | null) => {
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

const getDaysLeftLabel = (value?: string | null) => {
  if (!value) {
    return "Срок не указан";
  }

  const endDate = new Date(value);

  if (Number.isNaN(endDate.getTime())) {
    return "Срок не указан";
  }

  const now = new Date();
  const diffMs = endDate.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return "Лицензия истекла";
  }

  if (daysLeft === 0) {
    return "Истекает сегодня";
  }

  if (daysLeft === 1) {
    return "Остался 1 день";
  }

  return `Осталось ${daysLeft} дн.`;
};

const resolvePaymentStatus = (searchParams: URLSearchParams) =>
  searchParams.get("paymentStatus") || searchParams.get("payment");

export default function Profile() {
  const profileData = useStore((store) => store.profileData);
  const fetchProfileData = useStore((store) => store.fetchProfileData);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const fullName =
    [profileData?.FirstName, profileData?.LastName].filter(Boolean).join(" ") ||
    "Профиль компании";
  const initials =
    [profileData?.FirstName?.[0], profileData?.LastName?.[0]]
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "FC";
  const primaryRole = profileData?.Roles?.[0] ?? "Пользователь";
  const accountStatus = profileData?.IsActive ? "Активен" : "Требует внимания";
  const companyName = profileData?.CompanyName || "Компания не указана";
  const licenseEndDate = formatProfileDate(profileData?.LicenseDateStop);
  const nextPayment = profileData
    ? formatCurrency(
        profileData.LicenseNextPaymentAmount ?? profileData.LicensePrice,
      )
    : "Не указано";

  useEffect(() => {
    const paymentStatus = resolvePaymentStatus(searchParams);
    const orderId = searchParams.get("orderId");

    if (!paymentStatus) {
      return;
    }

    if (paymentStatus === "success") {
      toast.success("Оплата подтверждена", {
        id: "subscription-payment-status",
        description: orderId
          ? `Подтягиваем обновленные данные лицензии по заказу ${orderId}.`
          : "Подтягиваем обновленные данные лицензии в профиле.",
      });

      void fetchProfileData();
    }

    if (paymentStatus === "fail" || paymentStatus === "canceled") {
      toast.error("Оплата не завершена", {
        id: "subscription-payment-status",
        description: orderId
          ? `Заказ ${orderId} не завершен. Можно вернуться к выбору тарифа и попробовать еще раз.`
          : "Можно вернуться к выбору тарифа и попробовать еще раз.",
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
  }, [fetchProfileData, pathname, router, searchParams]);

  return (
    <div className="space-y-6 pb-12 pt-6 min-[1366px]:pt-8">
      <div className="flex justify-end">
        <InstructionsButton href="/knowledge-base" />
      </div>

      <ReportHero
        eyebrow="Профиль компании"
        title="Профиль, доступы и тариф"
        description="Управляйте персональными данными, реквизитами компании и параметрами лицензии в одном аккуратном рабочем пространстве."
        pills={
          <>
            <ReportPill
              icon={<UserRound className="h-4 w-4" />}
              label={fullName}
            />
            <ReportPill
              icon={<Building2 className="h-4 w-4" />}
              label={companyName}
            />
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label={primaryRole}
              accent="blue"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Статус профиля"
          value={accountStatus}
          description="Состояние учётной записи и готовность профиля к работе в системе."
          icon={<ShieldCheck className="h-5 w-5" />}
          tone={profileData?.IsActive ? "emerald" : "amber"}
        />
        <ReportMetricCard
          label="Текущий тариф"
          value={profileData?.LicenseTypeName || "Не указан"}
          description="Подписка, которая сейчас используется для компании."
          icon={<CreditCard className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Лицензия действует до"
          value={licenseEndDate}
          description={getDaysLeftLabel(profileData?.LicenseDateStop)}
          icon={<CalendarClock className="h-5 w-5" />}
          tone="amber"
        />
        <ReportMetricCard
          label="Следующий платёж"
          value={nextPayment}
          description="Ориентир по стоимости следующего лицензионного периода."
          icon={<KeyRound className="h-5 w-5" />}
          tone="slate"
        />
      </ReportMetricsGrid>

      <div className="grid gap-6 min-[1366px]:grid-cols-[minmax(0,1.2fr)_380px] min-[1600px]:grid-cols-[minmax(0,1.2fr)_420px]">
        <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.32)] backdrop-blur">
          <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] bg-slate-900 text-lg font-semibold text-white shadow-[0_24px_50px_-28px_rgba(15,23,42,0.5)]">
                  {initials}
                </div>

                <div className="max-w-2xl">
                  <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
                    Профиль
                  </Badge>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                    Личные данные и реквизиты
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Обновляйте имя, компанию и контакты без переходов по разным
                    разделам. Все ключевые данные аккаунта собраны в одном
                    месте.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 min-[1366px]:min-w-[280px] min-[1366px]:grid-cols-1 min-[1600px]:min-w-[320px]">
                <div className="rounded-[24px] border border-slate-200 bg-white/90 px-4 py-3 shadow-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Email для входа
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Mail className="h-4 w-4 text-blue-600" />
                    <span className="min-w-0 truncate">
                      {profileData?.Email || "Загрузка..."}
                    </span>
                  </div>
                </div>

                <div className="rounded-[24px] border border-slate-200 bg-white/90 px-4 py-3 shadow-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Компания
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Building2 className="h-4 w-4 text-emerald-600" />
                    <span className="min-w-0 truncate">{companyName}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(255,255,255,0.98))] p-4 sm:p-6">
            <ProfileForm />
          </div>
        </Card>

        <div className="space-y-6 min-[1366px]:sticky min-[1366px]:top-24 min-[1366px]:self-start">
          <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.32)] backdrop-blur">
            <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
              <div className="flex flex-col gap-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Тариф и лицензия
                </div>
                <div>
                  <h2 className="text-[1.7rem] font-semibold tracking-tight text-slate-950 xl:text-[1.55rem]">
                    Лицензия компании
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Следите за сроками, стоимостью и текущим тарифом без
                    необходимости открывать отдельные экраны.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6">
              <TariffTable />

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-6">
                <Button asChild className="h-12 rounded-2xl px-6 text-base">
                  <Link href="/subscription">Управлять тарифом</Link>
                </Button>

                <Link
                  href="/knowledge-base"
                  className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-700"
                >
                  <BookMarkedIcon size={18} />
                  Посмотреть инструкции и базу знаний
                  <MoveRightIcon size={16} />
                </Link>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_55%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(239,246,255,0.92))] shadow-[0_30px_80px_-50px_rgba(15,23,42,0.28)]">
            <div className="p-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Быстрые действия
              </div>

              <h3 className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
                Помощь и безопасность
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Откройте инструкции по платформе и при необходимости быстро
                свяжитесь с поддержкой по вопросам логина и доступа.
              </p>

              <div className="mt-5 space-y-3">
                <InstructionsButton href="/knowledge-base" />

                <a
                  href="mailto:pf1@werthebest.ru"
                  className="flex items-center justify-between rounded-[22px] border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700 transition hover:border-slate-300 hover:bg-white"
                >
                  <span className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-blue-600" />
                    pf1@werthebest.ru
                  </span>
                  <MoveRightIcon className="h-4 w-4 text-slate-400" />
                </a>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
