import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import ProfileForm from "@/components/Forms/ProfileForm/ProfileForm";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  BookMarkedIcon,
  CreditCard,
  MoveRightIcon,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import TariffTable from "./TariffTable/TariffTable";

export default function Profile() {
  return (
    <div className="space-y-6 pb-12 pt-6">
      <div className="flex justify-end">
        <InstructionsButton />
      </div>

      <ReportHero
        eyebrow="Профиль компании"
        title="Профиль и тариф"
        description="Управляйте личными данными, реквизитами компании и параметрами тарифа в одном месте."
        pills={
          <>
            <ReportPill
              icon={<UserRound className="h-4 w-4" />}
              label="Личные данные"
            />
            <ReportPill
              icon={<CreditCard className="h-4 w-4" />}
              label="Тариф и оплата"
              accent="blue"
            />
          </>
        }
      />

      <div className="grid gap-6">
        <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
          <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
            <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
              Профиль
            </Badge>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Личные данные
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Обновляйте имя, компанию и контактные данные для работы в
              платформе.
            </p>
          </div>

          <div className="p-2 sm:p-4">
            <ProfileForm />
          </div>
        </Card>

        <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
          <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <Badge className="rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-emerald-700">
                  Тариф
                </Badge>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  Тариф и оплата
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Следите за текущим тарифом, датами действия лицензии и
                  следующим платежом компании.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Управление лицензией
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            <TariffTable />

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <Button className="h-12 rounded-2xl px-8 text-base">
                Поменять тариф
              </Button>

              <Link
                href="#"
                className="flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-700"
              >
                <BookMarkedIcon size={18} />
                Помощь с сервисом
                <MoveRightIcon size={16} />
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
