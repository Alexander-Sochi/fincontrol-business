"use client";

import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Cable, Landmark, MailCheck, Sparkles } from "lucide-react";
import ApiBankIntegration from "./ApiBankIntegration";
import EmailStatementIntegration from "./EmailStatementIntegration";

export default function BankConnectionsHub() {
  return (
    <div className="space-y-6 pb-12 pt-6">
      <div className="flex justify-end">
        <InstructionsButton />
      </div>

      <ReportHero
        eyebrow="Интеграции с банками"
        title="Банковские интеграции"
        description="Подключайте прямые банковские каналы и почтовый импорт выписок в одном рабочем контуре."
        pills={
          <>
            <ReportPill
              icon={<Cable className="h-4 w-4" />}
              label="2 канала подключения"
            />
            <ReportPill
              icon={<Sparkles className="h-4 w-4" />}
              label="Автозагрузка операций"
              accent="blue"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Варианты подключения"
          value="2"
          description="API-интеграции и импорт выписок по email."
          icon={<Cable className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Поддерживаемые банки"
          value="6"
          description="Список прямых API-подключений уже готов к запуску."
          icon={<Landmark className="h-5 w-5" />}
          tone="amber"
        />
        <ReportMetricCard
          label="Импорт выписок"
          value="Активен"
          description="Операции можно загружать автоматически через почту."
          icon={<MailCheck className="h-5 w-5" />}
          tone="emerald"
        />
      </ReportMetricsGrid>

      <div className="grid gap-6">
        <ApiBankIntegration />
        <EmailStatementIntegration />
      </div>
    </div>
  );
}
