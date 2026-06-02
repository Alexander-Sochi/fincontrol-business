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
        eyebrow="Интеграции с банками"
        title="Т-Банк"
        description="Подключите банк, чтобы быстрее переносить операции из выписок в журнал."
        pills={
          <>
            <ReportPill
              icon={<Landmark className="h-4 w-4" />}
              label="Прямое подключение"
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
