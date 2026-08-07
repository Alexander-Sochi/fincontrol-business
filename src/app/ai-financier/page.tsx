import { BrainCircuit, FileBarChart2, ShieldCheck } from "lucide-react";

import AssistantChat from "@/components/AssistantChat";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";

export default function AIFinancierPage() {
  return (
    <div className="space-y-3 sm:space-y-4">
      <ReportHero
        eyebrow="AI-финансист на связи"
        title="Финансовая аналитика в формате диалога"
        description="Задайте вопрос: ассистент свяжет данные отчета, выделит ключевые изменения и поможет превратить цифры в понятное решение."
        pills={
          <>
            <ReportPill
              icon={<FileBarChart2 className="h-4 w-4" />}
              label="ОПиУ, ДДС и ABC"
            />
            <ReportPill
              icon={<BrainCircuit className="h-4 w-4" />}
              label="Ответы по данным отчета"
              accent="blue"
            />
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label="Защищенный контекст"
              accent="emerald"
            />
          </>
        }
      />

      <AssistantChat />
    </div>
  );
}
