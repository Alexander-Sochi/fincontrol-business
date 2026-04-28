import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PLATFORM_REQUISITES } from "@/data/platformRequisites";
import {
  BriefcaseBusiness,
  Building2,
  FileText,
  Mail,
  MapPin,
  Phone,
  Scale,
  ShieldCheck,
} from "lucide-react";

const contacts = [
  {
    href: `mailto:${PLATFORM_REQUISITES.email}`,
    icon: <Mail className="h-4 w-4 text-blue-600" />,
    label: "E-mail",
    value: PLATFORM_REQUISITES.email,
  },
  {
    href: PLATFORM_REQUISITES.phoneHref,
    icon: <Phone className="h-4 w-4 text-emerald-600" />,
    label: "Телефон",
    value: `${PLATFORM_REQUISITES.phone} · ${PLATFORM_REQUISITES.phoneNote}`,
  },
] as const;

const addresses = [
  {
    label: "Юридический адрес",
    value: PLATFORM_REQUISITES.legalAddress,
  },
  {
    label: "Фактический адрес",
    value: PLATFORM_REQUISITES.actualAddress,
  },
] as const;

export default function PlatformDetailsPage() {
  return (
    <div className="space-y-6 pb-12 pt-6 min-[1366px]:pt-8">
      <ReportHero
        eyebrow="О системе"
        title="Реквизиты платформы"
        description="Официальные данные платформы собраны в одном месте для договоров, бухгалтерии, платежей и внутренних согласований."
        pills={
          <>
            <ReportPill
              icon={<Building2 className="h-4 w-4" />}
              label={PLATFORM_REQUISITES.shortName}
            />
            <ReportPill
              icon={<FileText className="h-4 w-4" />}
              label={`ИНН ${PLATFORM_REQUISITES.inn}`}
              accent="blue"
            />
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label={`ОКВЭД ${PLATFORM_REQUISITES.okved}`}
              accent="emerald"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="ИНН"
          value={PLATFORM_REQUISITES.inn}
          description="Идентификационный номер налогоплательщика."
          icon={<FileText className="h-5 w-5" />}
          tone="slate"
        />
        <ReportMetricCard
          label="ОГРН"
          value={PLATFORM_REQUISITES.ogrn}
          description="Основной государственный регистрационный номер."
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="КПП"
          value={PLATFORM_REQUISITES.kpp}
          description="Код причины постановки на учет."
          icon={<Scale className="h-5 w-5" />}
          tone="amber"
        />
        <ReportMetricCard
          label="ОКВЭД"
          value={PLATFORM_REQUISITES.okved}
          description="Основной вид деятельности компании."
          icon={<BriefcaseBusiness className="h-5 w-5" />}
          tone="emerald"
        />
      </ReportMetricsGrid>

      <div className="grid gap-6 min-[1366px]:grid-cols-[minmax(0,1.15fr)_380px] min-[1600px]:grid-cols-[minmax(0,1.15fr)_420px]">
        <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.32)] backdrop-blur">
          <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] bg-slate-900 text-white shadow-[0_24px_50px_-28px_rgba(15,23,42,0.5)]">
                  <Building2 className="h-7 w-7" />
                </div>

                <div className="max-w-2xl">
                  <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
                    Платформа
                  </Badge>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                    {PLATFORM_REQUISITES.shortName}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Полное наименование организации:{" "}
                    <span className="font-semibold text-slate-900">
                      {PLATFORM_REQUISITES.fullName}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="rounded-[24px] border border-slate-200 bg-white/90 px-4 py-4 shadow-sm lg:max-w-[320px]">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Контактное лицо по бухгалтерии и финансам
                </div>
                <div className="mt-3 text-base font-semibold text-slate-950">
                  {PLATFORM_REQUISITES.accountingContact}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(255,255,255,0.98))] p-4 sm:p-6">
            <div className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-[0_22px_55px_-40px_rgba(15,23,42,0.22)]">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                <BriefcaseBusiness className="h-4 w-4 text-emerald-600" />
                Сфера деятельности
              </div>
              <div className="mt-3 text-lg font-semibold tracking-tight text-slate-950">
                ОКВЭД осн. {PLATFORM_REQUISITES.okved}
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Реквизиты можно использовать в официальных документах, платежных
                карточках и внутренних согласованиях.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((item) => (
                <div
                  key={item.label}
                  className="rounded-[28px] border border-slate-200 bg-white/95 p-5 shadow-[0_22px_55px_-40px_rgba(15,23,42,0.18)]"
                >
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    {item.label}
                  </div>
                  <p className="mt-3 break-words text-sm leading-6 text-slate-700">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <div className="space-y-6 min-[1366px]:sticky min-[1366px]:top-24 min-[1366px]:self-start">
          <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.32)] backdrop-blur">
            <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-emerald-100 text-emerald-700">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Контакты платформы
                  </div>
                  <div className="mt-1 text-lg font-semibold tracking-tight text-slate-950">
                    Для бухгалтерии и официальных запросов
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-4 sm:p-6">
              {contacts.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="group flex items-start gap-3 rounded-[24px] border border-slate-200 bg-slate-50/85 px-4 py-4 transition hover:border-blue-200 hover:bg-blue-50/70"
                >
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[16px] bg-white shadow-sm">
                    {item.icon}
                  </div>

                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      {item.label}
                    </div>
                    <div className="mt-2 break-words text-sm font-semibold leading-6 text-slate-900">
                      {item.value}
                    </div>
                  </div>
                </a>
              ))}

              <div className="rounded-[24px] border border-slate-200 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.95))] px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Наименование организации
                </div>
                <div className="mt-2 text-sm font-semibold leading-6 text-slate-950">
                  {PLATFORM_REQUISITES.shortName}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
