import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Landmark, ShieldCheck } from "lucide-react";

import ApiBankIntegration from "../../bank-integration/ApiBankIntegration";

export default function TBankIntegrationPage() {
  return (
    <div className="space-y-6 pb-12 pt-6">
      <div className="flex justify-end">
        <InstructionsButton />
      </div>

      <ReportHero
        eyebrow="Настройки"
        title="Интеграции"
        description="Подключайте банки и финансовые сервисы — операции будут автоматически попадать в журнал без ручной загрузки выписок."
        pills={
          <>
            <ReportPill
              icon={<Landmark className="h-4 w-4" />}
              label="6 подключений"
            />
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label="Доступ под контролем"
              accent="blue"
            />
          </>
        }
      />

      <ApiBankIntegration />
    </div>
  );
}
