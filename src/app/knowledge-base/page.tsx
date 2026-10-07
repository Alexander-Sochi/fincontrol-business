import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  ClipboardList,
  FileSpreadsheet,
  Landmark,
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
    href: "/knowledge-base/bank-reconciliation",
    badge: "Банки",
    title: "Сверка с банком",
    description:
      "Сравните свежую выписку банка с операциями в ФинТандеме и найдите платежи, которые требуют проверки.",
    icon: Landmark,
    tone: "blue",
  },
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
        eyebrow="Помощь"
        title="Помощь по работе в ФинТандеме"
        description="Инструкции и инструменты для проверки операций, работы с отчетами и интеграциями."
        pills={
          <>
            <ReportPill
              icon={<BookOpenText className="h-4 w-4" />}
              label={`${cards.length} раздела`}
            />
            <ReportPill
              icon={<ArrowRight className="h-4 w-4" />}
              label="Быстрый доступ к разделам"
              accent="blue"
            />
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const palette = {
            amber: {
              badge: "border-amber-200 bg-amber-50 text-amber-700",
              icon: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
              hover: "hover:border-amber-200",
            },
            blue: {
              badge: "border-blue-200 bg-blue-50 text-blue-700",
              icon: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
              hover: "hover:border-blue-200",
            },
            emerald: {
              badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
              icon: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
              hover: "hover:border-emerald-200",
            },
          }[card.tone];

          return (
            <Link key={card.href} href={card.href}>
              <Card
                className={`group h-full rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${palette.hover}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <Badge
                    className={`rounded-md px-2.5 py-1 text-[11px] uppercase tracking-[0.16em] ${palette.badge}`}
                  >
                    {card.badge}
                  </Badge>
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${palette.icon}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">
                  {card.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {card.description}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-medium text-slate-600">
                  <span>{card.href.endsWith("/bank-reconciliation") ? "Открыть сверку" : "Открыть инструкцию"}</span>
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
