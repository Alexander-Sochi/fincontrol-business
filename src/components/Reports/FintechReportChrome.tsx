"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

type ReportPillAccent = "white" | "blue" | "emerald" | "amber";
type ReportMetricTone = "slate" | "blue" | "emerald" | "rose" | "amber";

export function ReportHero({
  eyebrow,
  title,
  description,
  pills,
}: {
  eyebrow: string;
  title: string;
  description: string;
  pills?: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[22px] border border-slate-200/70 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.35)] min-[1920px]:rounded-[28px]">
      <div className="app-hero-surface relative overflow-hidden px-4 py-4 sm:px-5 sm:py-5 min-[1366px]:px-6 min-[1366px]:py-6">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-16 top-0 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-blue-400/10 blur-3xl" />
        </div>

        <div className="relative flex flex-col gap-4 min-[1366px]:flex-row min-[1366px]:items-end min-[1366px]:justify-between">
          <div className="max-w-3xl">
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-900/10 px-2.5 py-1 text-[10px] font-medium text-white/95 backdrop-blur xl:text-[11px]">
              {eyebrow}
            </div>

            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl min-[1366px]:text-[1.9rem] min-[1920px]:text-[2.25rem]">
              {title}
            </h1>

            <p className="mt-2.5 max-w-2xl text-[12px] leading-5 text-blue-100/90 md:text-[13px] xl:text-sm">
              {description}
            </p>
          </div>

          {pills ? (
            <div className="flex max-w-full flex-wrap gap-1.5">{pills}</div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function ReportPill({
  icon,
  label,
  accent = "white",
}: {
  icon: ReactNode;
  label: string;
  accent?: ReportPillAccent;
}) {
  const tone = {
    white: "border-white/20 bg-slate-900/10 text-white backdrop-blur",
    blue: "border-blue-200/80 bg-blue-100 text-blue-900",
    emerald: "border-emerald-200/80 bg-emerald-100 text-emerald-900",
    amber: "border-amber-200/80 bg-amber-100 text-amber-900",
  }[accent];

  return (
    <div
      className={cn(
        "inline-flex max-w-full items-start gap-2 rounded-full border px-2.5 py-1 text-[10px] font-medium leading-4 sm:items-center xl:px-3 xl:text-[11px]",
        tone,
      )}
    >
      <span className="mt-0.5 shrink-0 sm:mt-0">{icon}</span>
      <span className="min-w-0 whitespace-normal break-words">{label}</span>
    </div>
  );
}

export function ReportMetricsGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-2.5 md:grid-cols-2 min-[1366px]:grid-cols-4 min-[1366px]:gap-3">
      {children}
    </div>
  );
}

export function ReportMetricCard({
  label,
  value,
  description,
  icon,
  tone = "slate",
}: {
  label: string;
  value: string;
  description: string;
  icon: ReactNode;
  tone?: ReportMetricTone;
}) {
  const palette = {
    slate: {
      wrap: "border-slate-200 bg-white text-slate-900",
      icon: "bg-slate-100 text-slate-700",
      label: "text-slate-500",
    },
    blue: {
      wrap: "border-blue-200 bg-blue-50/80 text-blue-950",
      icon: "bg-blue-100 text-blue-700",
      label: "text-blue-700",
    },
    emerald: {
      wrap: "border-emerald-200 bg-emerald-50/80 text-emerald-950",
      icon: "bg-emerald-100 text-emerald-700",
      label: "text-emerald-700",
    },
    rose: {
      wrap: "border-rose-200 bg-rose-50/80 text-rose-950",
      icon: "bg-rose-100 text-rose-700",
      label: "text-rose-700",
    },
    amber: {
      wrap: "border-amber-200 bg-amber-50/80 text-amber-950",
      icon: "bg-amber-100 text-amber-700",
      label: "text-amber-700",
    },
  }[tone];

  return (
    <Card
      className={cn(
        "h-full min-w-0 rounded-[18px] border p-3.5 shadow-[0_18px_40px_-30px_rgba(15,23,42,0.3)] min-[1366px]:rounded-[20px] min-[1366px]:p-4 min-[1920px]:rounded-[22px]",
        palette.wrap,
      )}
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className={cn(
              "break-words text-[10px] font-medium xl:text-[11px]",
              palette.label,
            )}
          >
            {label}
          </div>
          <div className="mt-1.5 break-words text-lg font-semibold tracking-tight xl:text-xl">
            {value}
          </div>
          <div className="mt-1.5 break-words text-[10px] text-slate-500 xl:text-[11px]">
            {description}
          </div>
        </div>

        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl xl:h-10 xl:w-10",
            palette.icon,
          )}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}
