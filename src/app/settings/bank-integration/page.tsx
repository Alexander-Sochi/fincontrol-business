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
        eyebrow="Настройки"
        title="Интеграции"
        description="Подключайте банки и финансовые сервисы, а также настраивайте импорт выписок в одном месте."
        pills={
          <>
            <ReportPill
              icon={<Cable className="h-4 w-4" />}
              label="2 способа загрузки"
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
          description="Прямое подключение и импорт выписок."
          icon={<Cable className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Прямые подключения"
          value="3"
          description="Т-Банк, СберБизнес и Альфа-Банк."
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
