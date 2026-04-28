import { ReportHero } from "@/components/Reports/FintechReportChrome";
import { ArrowRight, CheckCircle2, Compass, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type KnowledgeMetricTone =
  | "slate"
  | "blue"
  | "emerald"
  | "amber"
  | "rose";

interface KnowledgeMetric {
  label: string;
  value: string;
  description: string;
  icon: ReactNode;
  tone?: KnowledgeMetricTone;
}

interface KnowledgeStep {
  number: string;
  title: string;
  description: string;
}

interface KnowledgeSection {
  badge: string;
  title: string;
  description: string;
  items: string[];
  tone?: "blue" | "emerald" | "amber";
}

const metricStyles: Record<
  KnowledgeMetricTone,
  {
    card: string;
    value: string;
    eyebrow: string;
    icon: string;
    note: string;
  }
> = {
  slate: {
    card: "border-slate-200 bg-white text-slate-950",
    value: "text-slate-950",
    eyebrow: "text-slate-500",
    icon: "bg-slate-100 text-slate-700",
    note: "text-slate-500",
  },
  blue: {
    card: "border-blue-200 bg-blue-50/90 text-blue-950",
    value: "text-blue-950",
    eyebrow: "text-blue-700",
    icon: "bg-white text-blue-700 ring-1 ring-blue-200",
    note: "text-blue-800/80",
  },
  emerald: {
    card: "border-emerald-200 bg-emerald-50/90 text-emerald-950",
    value: "text-emerald-950",
    eyebrow: "text-emerald-700",
    icon: "bg-white text-emerald-700 ring-1 ring-emerald-200",
    note: "text-emerald-800/80",
  },
  amber: {
    card: "border-amber-200 bg-amber-50/90 text-amber-950",
    value: "text-amber-950",
    eyebrow: "text-amber-700",
    icon: "bg-white text-amber-700 ring-1 ring-amber-200",
    note: "text-amber-800/80",
  },
  rose: {
    card: "border-rose-200 bg-rose-50/90 text-rose-950",
    value: "text-rose-950",
    eyebrow: "text-rose-700",
    icon: "bg-white text-rose-700 ring-1 ring-rose-200",
    note: "text-rose-800/80",
  },
};

const sectionStyles = {
  blue: {
    badge: "border-blue-200 bg-blue-50 text-blue-700",
    head: "bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.14),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.95),rgba(255,255,255,0.98))]",
    accent: "bg-blue-500",
    icon: "text-blue-600",
    glow: "bg-gradient-to-r from-transparent via-blue-400/75 to-transparent",
    item: "hover:border-blue-200/80 hover:bg-blue-50/35",
  },
  emerald: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    head: "bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.14),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.95),rgba(255,255,255,0.98))]",
    accent: "bg-emerald-500",
    icon: "text-emerald-600",
    glow: "bg-gradient-to-r from-transparent via-emerald-400/75 to-transparent",
    item: "hover:border-emerald-200/80 hover:bg-emerald-50/35",
  },
  amber: {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    head: "bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.14),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.95),rgba(255,255,255,0.98))]",
    accent: "bg-amber-500",
    icon: "text-amber-600",
    glow: "bg-gradient-to-r from-transparent via-amber-400/75 to-transparent",
    item: "hover:border-amber-200/80 hover:bg-amber-50/35",
  },
} as const;

export default function KnowledgeBasePage({
  eyebrow,
  title,
  description,
  pills,
  metrics,
  steps,
  sections,
}: {
  eyebrow: string;
  title: string;
  description: string;
  pills?: ReactNode;
  metrics: KnowledgeMetric[];
  steps: KnowledgeStep[];
  sections: KnowledgeSection[];
}) {
  const leadMetric = metrics[0];
  const sideMetrics = metrics.slice(1);
  const readTimeMinutes = Math.max(5, sections.length + steps.length);

  return (
    <div className="space-y-8 pb-12 pt-6">
      <ReportHero
        eyebrow={eyebrow}
        title={title}
        description={description}
        pills={pills}
      />

      <section className="grid gap-6 min-[1366px]:grid-cols-[minmax(0,1.2fr)_340px] min-[1600px]:grid-cols-[minmax(0,1.2fr)_360px]">
        <Card className="overflow-hidden rounded-[34px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
          <div className="relative overflow-hidden bg-[linear-gradient(180deg,rgba(248,250,252,0.96),rgba(241,245,249,0.76))] p-5 sm:p-6">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -left-14 top-0 h-40 w-40 rounded-full bg-blue-100/80 blur-3xl" />
              <div className="absolute right-0 top-0 h-44 w-44 rounded-full bg-cyan-100/70 blur-3xl" />
              <div className="absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-emerald-100/60 blur-3xl" />
            </div>

            <div className="relative">
              <Badge className="rounded-full border-slate-200 bg-white/90 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-slate-700">
                Навигатор
              </Badge>
              <h2 className="mt-3 text-[1.95rem] font-semibold tracking-tight text-slate-950 sm:text-[2.25rem]">
                Что вы действительно заберете из этой страницы
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 sm:text-[15px]">
                Это не справка ради справки. Мы собрали здесь короткий рабочий маршрут,
                ключевые опоры и практические блоки, чтобы вы быстрее переходили от
                чтения к действию в продукте.
              </p>

              {leadMetric ? (
                <div
                  className={cn(
                    "mt-6 rounded-[30px] border p-6 shadow-[0_22px_60px_-40px_rgba(15,23,42,0.28)]",
                    metricStyles[leadMetric.tone ?? "slate"].card,
                  )}
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="max-w-2xl">
                      <div
                        className={cn(
                          "text-[11px] font-semibold uppercase tracking-[0.22em]",
                          metricStyles[leadMetric.tone ?? "slate"].eyebrow,
                        )}
                      >
                        {leadMetric.label}
                      </div>
                      <div
                        className={cn(
                          "mt-3 text-[2rem] font-semibold tracking-tight sm:text-[2.35rem]",
                          metricStyles[leadMetric.tone ?? "slate"].value,
                        )}
                      >
                        {leadMetric.value}
                      </div>
                      <p
                        className={cn(
                          "mt-3 text-sm leading-6 sm:text-[15px]",
                          metricStyles[leadMetric.tone ?? "slate"].note,
                        )}
                      >
                        {leadMetric.description}
                      </p>
                    </div>

                    <div
                      className={cn(
                        "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-[0_20px_40px_-26px_rgba(15,23,42,0.34)]",
                        metricStyles[leadMetric.tone ?? "slate"].icon,
                      )}
                    >
                      {leadMetric.icon}
                    </div>
                  </div>
                </div>
              ) : null}

              {sideMetrics.length > 0 ? (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {sideMetrics.map((metric) => {
                    const palette = metricStyles[metric.tone ?? "slate"];

                    return (
                      <div
                        key={metric.label}
                        className={cn(
                          "rounded-[28px] border p-5 shadow-[0_20px_50px_-40px_rgba(15,23,42,0.22)]",
                          palette.card,
                        )}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div
                              className={cn(
                                "text-[11px] font-semibold uppercase tracking-[0.2em]",
                                palette.eyebrow,
                              )}
                            >
                              {metric.label}
                            </div>
                            <div className={cn("mt-2 text-xl font-semibold tracking-tight", palette.value)}>
                              {metric.value}
                            </div>
                          </div>
                          <div
                            className={cn(
                              "flex h-11 w-11 items-center justify-center rounded-2xl",
                              palette.icon,
                            )}
                          >
                            {metric.icon}
                          </div>
                        </div>
                        <p className={cn("mt-3 text-sm leading-6", palette.note)}>
                          {metric.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              <div className="mt-5 flex flex-wrap gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
                <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5">
                  Около {readTimeMinutes} минут на чтение
                </span>
                <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5">
                  {sections.length} смысловых блоков
                </span>
                <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5">
                  {steps.length} шаг{steps.length > 1 ? "а" : ""} до результата
                </span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden rounded-[34px] border border-slate-900/80 bg-slate-950 text-white shadow-[0_34px_90px_-48px_rgba(15,23,42,0.65)]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-0 top-0 h-44 w-44 rounded-full bg-blue-500/25 blur-3xl" />
            <div className="absolute bottom-0 right-0 h-48 w-48 rounded-full bg-emerald-500/15 blur-3xl" />
          </div>

          <div className="relative p-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] uppercase tracking-[0.22em] text-blue-100">
              <Compass className="h-4 w-4" />
              Карта чтения
            </div>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white">
              Куда смотреть сначала, если времени мало
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Идите сверху вниз. Сначала берите общую логику раздела, затем нужный
              тематический блок и только после этого уходите в детали продукта.
            </p>

            <div className="mt-6 space-y-3">
              {sections.map((section, index) => (
                <div
                  key={section.title}
                  className="rounded-[24px] border border-white/10 bg-white/5 p-4 transition duration-200 hover:border-white/20 hover:bg-white/10"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-200/90">
                        {section.badge}
                      </div>
                      <div className="mt-2 text-base font-semibold text-white">
                        {section.title}
                      </div>
                    </div>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-blue-100/80">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {section.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-[24px] border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-300">
              Не читайте эту страницу как теорию. Берите один блок, сразу
              соотносите его с экраном в продукте и возвращайтесь только за следующей
              опорой.
            </div>
          </div>
        </Card>
      </section>

      <Card className="overflow-hidden rounded-[34px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
        <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.94),rgba(255,255,255,0.98))] px-6 py-6">
          <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
            Рабочий сценарий
          </Badge>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-[2rem]">
            Как пройти раздел и не потерять нить
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 sm:text-[15px]">
            Ниже не просто список шагов, а реальная последовательность, которая
            помогает быстро войти в задачу, не промахнуться с фокусом и довести
            работу до понятного результата.
          </p>
        </div>

        <div className="grid gap-4 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(241,245,249,0.68))] p-4 lg:grid-cols-3 sm:p-6">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className="relative overflow-hidden rounded-[30px] border border-slate-200/80 bg-white/92 p-5 shadow-[0_22px_55px_-42px_rgba(15,23,42,0.24)]"
            >
              <div className="pointer-events-none absolute right-4 top-4 text-[56px] font-semibold leading-none text-slate-100">
                {step.number}
              </div>
              <div className="relative">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-600">
                  Шаг {step.number}
                  {index < steps.length - 1 ? (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  )}
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-12">
        {sections.map((section, index) => {
          const palette = sectionStyles[section.tone ?? "blue"];
          const spanClass =
            index === 0 || index === sections.length - 1
              ? "xl:col-span-12"
              : "xl:col-span-6";

          return (
            <Card
              key={section.title}
              className={cn(
                "overflow-hidden rounded-[34px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur",
                spanClass,
              )}
            >
              <div className={cn("relative border-b border-slate-200 px-6 py-6", palette.head)}>
                <div className={cn("absolute inset-x-6 bottom-0 h-px", palette.glow)} />
                <div className="flex items-start justify-between gap-4">
                  <div className="max-w-3xl">
                    <Badge
                      className={cn(
                        "rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.22em]",
                        palette.badge,
                      )}
                    >
                      {section.badge}
                    </Badge>
                    <h3 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-[2rem]">
                      {section.title}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-[15px]">
                      {section.description}
                    </p>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/85 text-sm font-semibold text-slate-700 shadow-[0_20px_45px_-32px_rgba(15,23,42,0.25)] ring-1 ring-slate-200/80">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div
                  className={cn(
                    "grid gap-3",
                    spanClass === "xl:col-span-12" ? "lg:grid-cols-3" : "sm:grid-cols-2",
                  )}
                >
                  {section.items.map((item, itemIndex) => (
                    <div
                      key={item}
                      className={cn(
                        "rounded-[26px] border border-slate-100 bg-slate-50/85 p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_24px_44px_-34px_rgba(15,23,42,0.2)]",
                        palette.item,
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-[0_16px_30px_-24px_rgba(15,23,42,0.28)] ring-1 ring-slate-200">
                          <CheckCircle2 className={cn("h-4.5 w-4.5", palette.icon)} />
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                            Фокус {itemIndex + 1}
                          </div>
                          <p className="mt-2 text-sm leading-6 text-slate-700">
                            {item}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className={cn("h-2.5 w-2.5 rounded-full", palette.accent)} />
                  Смотрите на раздел как на рабочую опору, а не как на формальную памятку.
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
