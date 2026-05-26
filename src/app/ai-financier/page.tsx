import { BrainCircuit, FileBarChart2, ShieldCheck } from "lucide-react";

import AssistantChat from "@/components/AssistantChat";
import { ReportHero, ReportPill } from "@/components/Reports/FintechReportChrome";

export default function AIFinancierPage() {
  return (
    <div className="space-y-3 sm:space-y-4">
      <ReportHero
        eyebrow="AI-финансист"
        title="Чат-ассистент для анализа отчетов"
        description="MVP уже подключен к ОПиУ, ДДС и ABC: можно задавать вопросы по выбранному периоду, разбирать прибыль, движение денег, ассортимент и формировать выводы по отчетам."
        pills={
          <>
            <ReportPill
              icon={<FileBarChart2 className="h-4 w-4" />}
              label="Контекст: ОПиУ, ДДС и ABC"
            />
            <ReportPill
              icon={<BrainCircuit className="h-4 w-4" />}
              label="Ответы по данным отчета"
              accent="blue"
            />
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label="AI-ключ хранится на сервере"
              accent="emerald"
            />
          </>
        }
      />

      <AssistantChat />
    </div>
  );
}
