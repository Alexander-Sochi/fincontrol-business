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
    <section className="overflow-hidden rounded-[32px] border border-slate-200/70 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.35)]">
      <div className="app-hero-surface relative overflow-hidden px-6 py-7 md:px-8 md:py-8">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-16 top-0 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-blue-400/10 blur-3xl" />
        </div>

        <div className="relative flex flex-col gap-6 2xl:flex-row 2xl:items-end 2xl:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-900/10 px-3 py-1.5 text-xs font-medium text-white/95 backdrop-blur">
              {eyebrow}
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-white md:text-4xl">
              {title}
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100/90 md:text-base">
              {description}
            </p>
          </div>

          {pills ? <div className="flex flex-wrap gap-2">{pills}</div> : null}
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
        "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium",
        tone,
      )}
    >
      {icon}
      <span>{label}</span>
    </div>
  );
}

export function ReportMetricsGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">{children}</div>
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
        "rounded-[24px] border p-5 shadow-[0_18px_40px_-30px_rgba(15,23,42,0.3)]",
        palette.wrap,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className={cn("text-sm font-medium", palette.label)}>
            {label}
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight">
            {value}
          </div>
          <div className="mt-2 text-xs text-slate-500">{description}</div>
        </div>

        <div
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-2xl",
            palette.icon,
          )}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}
