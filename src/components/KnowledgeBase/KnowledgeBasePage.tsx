import { ReportHero } from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  ListChecks,
  Table2,
} from "lucide-react";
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

interface KnowledgeField {
  name: string;
  meaning: string;
  example?: string;
}

interface KnowledgeSection {
  id?: string;
  badge: string;
  title: string;
  description: string;
  items: string[];
  fields?: KnowledgeField[];
  note?: string;
  tone?: "blue" | "emerald" | "amber";
}

const metricStyles: Record<
  KnowledgeMetricTone,
  {
    card: string;
    label: string;
    icon: string;
  }
> = {
  slate: {
    card: "border-slate-200 bg-white",
    label: "text-slate-500",
    icon: "bg-slate-100 text-slate-700",
  },
  blue: {
    card: "border-blue-200 bg-blue-50",
    label: "text-blue-700",
    icon: "bg-white text-blue-700 ring-1 ring-blue-200",
  },
  emerald: {
    card: "border-emerald-200 bg-emerald-50",
    label: "text-emerald-700",
    icon: "bg-white text-emerald-700 ring-1 ring-emerald-200",
  },
  amber: {
    card: "border-amber-200 bg-amber-50",
    label: "text-amber-700",
    icon: "bg-white text-amber-700 ring-1 ring-amber-200",
  },
  rose: {
    card: "border-rose-200 bg-rose-50",
    label: "text-rose-700",
    icon: "bg-white text-rose-700 ring-1 ring-rose-200",
  },
};

const sectionStyles = {
  blue: {
    badge: "border-blue-200 bg-blue-50 text-blue-700",
    marker: "bg-blue-600",
    icon: "text-blue-600",
    row: "border-blue-100 bg-blue-50/45",
  },
  emerald: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    marker: "bg-emerald-600",
    icon: "text-emerald-600",
    row: "border-emerald-100 bg-emerald-50/45",
  },
  amber: {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    marker: "bg-amber-500",
    icon: "text-amber-600",
    row: "border-amber-100 bg-amber-50/45",
  },
} as const;

function sectionId(section: KnowledgeSection, index: number) {
  return section.id ?? `section-${index + 1}`;
}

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
  return (
    <div className="space-y-6 pb-12 pt-6">
      <ReportHero
        eyebrow={eyebrow}
        title={title}
        description={description}
        pills={pills}
      />

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Card className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-950">
                Главное перед началом
              </h2>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {metrics.map((metric) => {
                const palette = metricStyles[metric.tone ?? "slate"];

                return (
                  <div
                    key={metric.label}
                    className={cn(
                      "rounded-lg border p-4",
                      palette.card,
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div
                          className={cn(
                            "text-[11px] font-semibold uppercase tracking-[0.16em]",
                            palette.label,
                          )}
                        >
                          {metric.label}
                        </div>
                        <div className="mt-2 text-lg font-semibold leading-6 text-slate-950">
                          {metric.value}
                        </div>
                      </div>
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                          palette.icon,
                        )}
                      >
                        {metric.icon}
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {metric.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-blue-600" />
                <h2 className="text-base font-semibold text-slate-950">
                  Быстрый маршрут
                </h2>
              </div>
              <Badge variant="outline" className="rounded-md text-xs">
                {steps.length} шага
              </Badge>
            </div>

            <div className="grid gap-3 lg:grid-cols-3">
              {steps.map((step, index) => (
                <div
                  key={step.number}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-slate-900 ring-1 ring-slate-200">
                      {step.number}
                    </span>
                    Шаг
                    {index < steps.length - 1 ? (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    ) : null}
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm xl:sticky xl:top-4 xl:self-start">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-950">
              Навигация
            </h2>
          </div>
          <div className="mt-3 grid gap-1.5">
            {sections.map((section, index) => {
              const palette = sectionStyles[section.tone ?? "blue"];

              return (
                <a
                  key={section.title}
                  href={`#${sectionId(section, index)}`}
                  className="group flex items-start gap-2 rounded-lg px-2 py-2 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
                >
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      palette.marker,
                    )}
                  />
                  <span className="leading-5">{section.title}</span>
                </a>
              );
            })}
          </div>
        </Card>
      </section>

      <section className="grid gap-4">
        {sections.map((section, index) => {
          const palette = sectionStyles[section.tone ?? "blue"];

          return (
            <Card
              key={section.title}
              id={sectionId(section, index)}
              className="scroll-mt-6 rounded-lg border border-slate-200 bg-white shadow-sm"
            >
              <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="max-w-4xl">
                    <Badge
                      className={cn(
                        "rounded-md px-2.5 py-1 text-[11px] uppercase tracking-[0.16em]",
                        palette.badge,
                      )}
                    >
                      {section.badge}
                    </Badge>
                    <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
                      {section.title}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {section.description}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-600">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-5">
                <div className="grid gap-3 lg:grid-cols-3">
                  {section.items.map((item, itemIndex) => (
                    <div
                      key={`${section.title}-${itemIndex}`}
                      className={cn(
                        "rounded-lg border p-4",
                        palette.row,
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2
                          className={cn("mt-1 h-4 w-4 shrink-0", palette.icon)}
                        />
                        <p className="text-sm leading-6 text-slate-700">
                          {item}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {section.fields?.length ? (
                  <div className="overflow-hidden rounded-lg border border-slate-200">
                    <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                      <Table2 className="h-4 w-4 text-blue-600" />
                      <h3 className="text-sm font-semibold text-slate-950">
                        Поля и значения
                      </h3>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {section.fields.map((field) => (
                        <div
                          key={field.name}
                          className="grid gap-2 px-4 py-3 text-sm md:grid-cols-[220px_minmax(0,1fr)_minmax(180px,0.55fr)]"
                        >
                          <div className="font-semibold text-slate-950">
                            {field.name}
                          </div>
                          <div className="leading-6 text-slate-600">
                            {field.meaning}
                          </div>
                          {field.example ? (
                            <div className="rounded-md bg-slate-50 px-2.5 py-2 text-xs leading-5 text-slate-500">
                              {field.example}
                            </div>
                          ) : (
                            <div className="hidden md:block" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {section.note ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
                    {section.note}
                  </div>
                ) : null}
              </div>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
