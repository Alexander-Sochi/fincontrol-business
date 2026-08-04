import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  ClipboardList,
  FileSpreadsheet,
  PlugZap,
} from "lucide-react";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const cards = [
  {
    href: "/knowledge-base/data-input",
    badge: "Операции",
    title: "Журнал операций и ввод данных",
    description:
      "Как загружать операции, фильтровать журнал, править данные и сохранять изменения без лишних шагов.",
    icon: FileSpreadsheet,
    tone: "blue",
  },
  {
    href: "/knowledge-base/reports",
    badge: "Отчеты",
    title: "ДДС, ОПиУ и аналитика",
    description:
      "Как читать ключевые отчеты, выбирать периоды и использовать срезы для финансового анализа.",
    icon: ClipboardList,
    tone: "emerald",
  },
  {
    href: "/knowledge-base/onec",
    badge: "Интеграции",
    title: "Подключение и синхронизация 1С",
    description:
      "Простая инструкция: что попросить у администратора 1С, как подключиться, выбрать счета, запустить загрузку и найти проводки в журнале.",
    icon: PlugZap,
    tone: "amber",
  },
] as const;

export default function KnowledgeBaseIndexPage() {
  return (
    <div className="space-y-6 pb-12 pt-6">
      <ReportHero
        eyebrow="База знаний"
        title="Инструкции по работе в платформе"
        description="Короткие и понятные инструкции по ключевым модулям: операции, отчеты и ежедневная работа с финансовыми данными."
        pills={
          <>
            <ReportPill
              icon={<BookOpenText className="h-4 w-4" />}
              label={`${cards.length} раздела`}
            />
            <ReportPill
              icon={<ArrowRight className="h-4 w-4" />}
              label="Быстрый доступ к инструкциям"
              accent="blue"
            />
          </>
        }
      />

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          const badgeTone = {
            amber: "border-amber-200 bg-amber-50 text-amber-700",
            blue: "border-blue-200 bg-blue-50 text-blue-700",
            emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
          }[card.tone];

          return (
            <Link key={card.href} href={card.href}>
              <Card className="group h-full overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] transition hover:-translate-y-1 hover:shadow-[0_34px_90px_-55px_rgba(15,23,42,0.42)]">
                <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.1),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
                  <Badge
                    className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.22em] ${badgeTone}`}
                  >
                    {card.badge}
                  </Badge>
                  <div className="mt-4 flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
                        {card.title}
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {card.description}
                      </p>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 transition group-hover:bg-blue-50 group-hover:text-blue-700">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between px-6 py-5 text-sm font-medium text-slate-600">
                  <span>Открыть инструкцию</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
