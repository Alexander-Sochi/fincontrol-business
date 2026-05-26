"use client";

import {
  BarChart3,
  Database,
  FileSpreadsheet,
  Landmark,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const LONG_LOADING_DELAY_MS = 15_000;

type LoaderVariant = "data" | "report";

type LoaderProps = {
  badge?: string;
  className?: string;
  delayMs?: number;
  description?: string;
  label?: string;
  pipeline?: string;
  steps?: [string, string, string];
  title?: string;
  variant?: LoaderVariant;
};

const LOADER_COPY: Record<
  LoaderVariant,
  {
    badge: string;
    description: string;
    label: string;
    pipeline: string;
    steps: [string, string, string];
    title: string;
  }
> = {
  data: {
    badge: "Идет обработка",
    description:
      "Сверяем данные и готовим таблицу. Экран обновится автоматически, как только расчет закончится.",
    label: "Загружаем данные",
    pipeline: "Подготовка таблицы",
    steps: ["Источник", "Проверка", "Таблица"],
    title: "Данные собираются дольше обычного",
  },
  report: {
    badge: "Долгая сборка",
    description:
      "Сверяем операции, счета и периоды. Таблица обновится автоматически, как только финансовая витрина будет готова.",
    label: "Загружаем отчет",
    pipeline: "Финансовая витрина",
    steps: ["Операции", "Счета", "Периоды"],
    title: "Отчет собирается дольше обычного",
  },
};

const STEP_ICONS = [Database, Landmark, FileSpreadsheet];
const STEP_TONES = [
  "border-blue-200 bg-blue-50 text-blue-700",
  "border-emerald-200 bg-emerald-50 text-emerald-700",
  "border-amber-200 bg-amber-50 text-amber-700",
];

const FLOW_BARS = [
  "w-[84%] bg-[linear-gradient(90deg,#2563eb,#14b8a6,#f59e0b,#2563eb)]",
  "w-[67%] bg-[linear-gradient(90deg,#14b8a6,#2563eb,#e11d48,#14b8a6)]",
  "w-[92%] bg-[linear-gradient(90deg,#f59e0b,#2563eb,#14b8a6,#f59e0b)]",
];

export default function Loading({
  badge,
  className,
  delayMs = LONG_LOADING_DELAY_MS,
  description,
  label,
  pipeline,
  steps,
  title,
  variant = "data",
}: LoaderProps) {
  const [isLongWait, setIsLongWait] = useState(() => delayMs <= 0);
  const variantCopy = LOADER_COPY[variant];
  const copy = {
    ...variantCopy,
    badge: badge ?? variantCopy.badge,
    description: description ?? variantCopy.description,
    label: label ?? variantCopy.label,
    pipeline: pipeline ?? variantCopy.pipeline,
    steps: steps ?? variantCopy.steps,
    title: title ?? variantCopy.title,
  };

  useEffect(() => {
    if (delayMs <= 0) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setIsLongWait(true);
    }, delayMs);

    return () => window.clearTimeout(timeoutId);
  }, [delayMs]);

  if (!isLongWait) {
    return (
      <div
        className={cn(
          "flex h-max min-h-[168px] items-center justify-center p-8",
          className,
        )}
        role="status"
        aria-label={copy.label}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-16 w-16 animate-spin rounded-full border-8 border-primary border-t-transparent" />
          <div>
            <div className="text-sm font-semibold text-slate-700">
              {copy.label}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Обычно это занимает несколько секунд
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex min-h-[240px] items-center justify-center overflow-hidden p-3 sm:p-4 md:p-6",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <div className="report-loader-panel relative w-full max-w-[760px] overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/95 p-4 shadow-[0_28px_80px_-42px_rgba(15,23,42,0.42)] md:p-5">
        <div className="relative grid gap-5 md:grid-cols-[168px_minmax(0,1fr)] md:items-center">
          <div className="flex items-center justify-center">
            <div className="report-loader-emblem" aria-hidden="true">
              <div className="report-loader-ring" />
              <div className="report-loader-core">
                <BarChart3 className="h-8 w-8 text-blue-700" />
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                {copy.badge}
              </div>
              <div>
                <h3 className="text-[17px] font-semibold leading-tight text-slate-950 md:text-xl">
                  {copy.title}
                </h3>
                <p className="mt-1.5 max-w-xl text-[12px] leading-5 text-slate-500 md:text-[13px]">
                  {copy.description}
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {copy.steps.map((step, index) => {
                const Icon = STEP_ICONS[index] ?? FileSpreadsheet;

                return (
                  <div
                    key={step}
                    className={cn(
                      "report-loader-step flex min-w-0 items-center gap-2 rounded-[16px] border px-3 py-2.5 shadow-sm",
                      STEP_TONES[index],
                    )}
                    style={{ animationDelay: `${index * 180}ms` }}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate text-[12px] font-semibold">
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-[18px] border border-slate-200 bg-slate-50/80 p-3">
              <div className="mb-2 flex items-center justify-between gap-3 text-[11px] font-medium text-slate-500">
                <span>{copy.pipeline}</span>
                <span className="shrink-0 text-blue-700">15+ сек</span>
              </div>
              <div className="space-y-2">
                {FLOW_BARS.map((barClassName, index) => (
                  <div
                    key={barClassName}
                    className="h-1.5 overflow-hidden rounded-full bg-white shadow-inner"
                  >
                    <div
                      className={cn(
                        "report-loader-flow h-full rounded-full",
                        barClassName,
                      )}
                      style={{ animationDelay: `${index * 220}ms` }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
