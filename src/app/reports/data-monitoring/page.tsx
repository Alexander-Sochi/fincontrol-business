import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import EmptyState from "@/components/EmptyState/EmptyState";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { requireTariffAccess } from "@/lib/tariffAccessServer";
import { Activity, ShieldCheck, Sparkles } from "lucide-react";

export default async function Page() {
  await requireTariffAccess("/reports/data-monitoring");

  return (
    <div className="space-y-6 pb-12 pt-6">
      <div className="flex justify-end">
        <InstructionsButton href="/knowledge-base/reports" />
      </div>

      <ReportHero
        eyebrow="Marketplace"
        title="Мониторинг данных"
        description="Маршрут уже открыт для тарифа Marketplace. Здесь появится контроль загрузки, пропусков и расхождений по данным маркетплейсов."
        pills={
          <>
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label="Доступно в Marketplace"
              accent="blue"
            />
            <ReportPill
              icon={<Sparkles className="h-4 w-4" />}
              label="Модуль готовится"
            />
          </>
        }
      />

      <EmptyState
        title="Скоро здесь будет мониторинг данных"
        description="Подготовим контроль полноты загрузки, предупреждения о пропусках и сигналы по расхождениям, чтобы команда быстрее замечала проблемы в данных."
        icon={<Activity className="h-5 w-5" />}
        height="h-[320px]"
      />
    </div>
  );
}
