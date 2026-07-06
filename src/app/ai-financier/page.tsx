import {
  BrainCircuit,
  ChartNoAxesCombined,
  FileBarChart2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import AssistantChat from "@/components/AssistantChat";
import { ReportPill } from "@/components/Reports/FintechReportChrome";

export default function AIFinancierPage() {
  return (
    <div className="space-y-3 sm:space-y-4">
      <section className="app-hero-surface relative isolate overflow-hidden rounded-[18px] border border-blue-300/30 shadow-[0_32px_90px_-42px_rgba(30,64,175,0.75)] sm:rounded-[24px] min-[1450px]:rounded-[30px]">
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full border border-white/15 bg-white/10 blur-[1px]" />
        <div className="pointer-events-none absolute -bottom-28 right-[18%] h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl" />

        <div className="relative grid min-h-[180px] items-center gap-5 px-4 py-5 sm:min-h-[190px] sm:px-6 sm:py-6 md:px-7 min-[1180px]:grid-cols-[minmax(0,1fr)_300px] min-[1450px]:min-h-[220px] min-[1450px]:gap-6 min-[1450px]:px-9 min-[1450px]:py-8">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex max-w-full items-center gap-2 rounded-full border border-white/20 bg-slate-950/10 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md sm:px-3 sm:text-[11px] sm:tracking-[0.16em]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
              </span>
              AI-финансист на связи
            </div>

            <h1 className="max-w-2xl text-[1.4rem] font-semibold leading-[1.1] tracking-[-0.035em] text-white min-[380px]:text-[1.55rem] sm:text-[1.85rem] md:text-[2rem] min-[1450px]:text-[2.35rem]">
              Финансовая аналитика в формате диалога
            </h1>
            <p className="mt-2.5 max-w-2xl text-[13px] leading-[1.45rem] text-blue-50/90 sm:mt-3 sm:text-sm sm:leading-6 min-[1450px]:text-[15px]">
              Задайте вопрос — ассистент свяжет данные отчёта, выделит ключевые
              изменения и поможет превратить цифры в понятное решение.
            </p>

            <div className="mt-3.5 flex max-w-full flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
              <ReportPill
                icon={<FileBarChart2 className="h-4 w-4" />}
                label="ОПиУ, ДДС и ABC"
              />
              <ReportPill
                icon={<BrainCircuit className="h-4 w-4" />}
                label="Ответы по данным отчёта"
                accent="blue"
              />
              <ReportPill
                icon={<ShieldCheck className="h-4 w-4" />}
                label="Защищённый контекст"
                accent="emerald"
              />
            </div>
          </div>

          <div className="relative hidden h-[168px] items-center justify-center min-[1180px]:flex">
            <div className="absolute h-40 w-40 rounded-full border border-white/20" />
            <div className="absolute h-28 w-28 rounded-full border border-dashed border-white/25" />
            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-2xl border border-white/20 bg-white/15 px-3 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md">
              <ChartNoAxesCombined className="h-4 w-4 text-cyan-200" />
              Динамика
            </div>
            <div className="absolute bottom-3 right-0 flex items-center gap-2 rounded-2xl border border-white/20 bg-white/15 px-3 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md">
              <Sparkles className="h-4 w-4 text-amber-200" />
              Выводы
            </div>
            <div className="relative flex h-20 w-20 items-center justify-center rounded-[26px] border border-white/30 bg-white/20 text-white shadow-[0_24px_60px_-18px_rgba(15,23,42,0.45)] backdrop-blur-xl">
              <BrainCircuit className="h-9 w-9" />
              <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-[3px] border-blue-500 bg-emerald-300" />
            </div>
          </div>
        </div>
      </section>

      <AssistantChat />
    </div>
  );
}
