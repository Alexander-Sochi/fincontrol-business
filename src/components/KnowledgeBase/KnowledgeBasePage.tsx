import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
} from "@/components/Reports/FintechReportChrome";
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

const sectionStyles = {
  blue: {
    badge: "border-blue-200 bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
    head: "bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))]",
  },
  emerald: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
    head: "bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))]",
  },
  amber: {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
    head: "bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))]",
  },
};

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

      <ReportMetricsGrid>
        {metrics.map((metric) => (
          <ReportMetricCard
            key={metric.label}
            label={metric.label}
            value={metric.value}
            description={metric.description}
            icon={metric.icon}
            tone={metric.tone ?? "slate"}
          />
        ))}
      </ReportMetricsGrid>

      <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
        <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.1),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
          <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
            Быстрый старт
          </Badge>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
            Как начать работу
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Короткий маршрут, который помогает быстро пройти по основным
            действиям и не потерять контекст.
          </p>
        </div>

        <div className="grid gap-4 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(241,245,249,0.66))] p-4 sm:grid-cols-3 sm:p-6">
          {steps.map((step) => (
            <div
              key={step.number}
              className="rounded-[28px] border border-white/80 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-sm font-semibold text-white">
                {step.number}
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-950">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 2xl:grid-cols-2">
        {sections.map((section) => {
          const palette = sectionStyles[section.tone ?? "blue"];

          return (
            <Card
              key={section.title}
              className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur"
            >
              <div
                className={cn(
                  "border-b border-slate-200 px-6 py-6",
                  palette.head,
                )}
              >
                <Badge
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.22em]",
                    palette.badge,
                  )}
                >
                  {section.badge}
                </Badge>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  {section.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {section.description}
                </p>
              </div>

              <div className="space-y-4 p-6">
                {section.items.map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <div
                      className={cn(
                        "mt-2 h-2.5 w-2.5 shrink-0 rounded-full",
                        palette.dot,
                      )}
                    />
                    <p className="text-sm leading-6 text-slate-700">{item}</p>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
