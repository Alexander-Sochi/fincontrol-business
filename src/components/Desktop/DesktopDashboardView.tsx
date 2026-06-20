import {
  Activity,
  BarChart3,
  CalendarRange,
  Landmark,
  LayoutGrid,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";

import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import DesktopDashboardOverview from "@/components/Desktop/DesktopDashboardOverview";
import { Card } from "@/components/ui/card";
import {
  type DesktopDashboardIconKey,
  type DesktopDashboardResponse,
  type DesktopDashboardTone,
  type DesktopDashboardWidget,
} from "@/lib/desktopDashboard";
import { cn } from "@/lib/utils";

const toneStyles: Record<
  DesktopDashboardTone,
  {
    dot: string;
    text: string;
    progress: string;
    track: string;
    iconWrap: string;
    sectionSurface: string;
    pill: string;
  }
> = {
  slate: {
    dot: "bg-slate-400",
    text: "text-slate-600",
    progress: "bg-slate-400",
    track: "bg-slate-200",
    iconWrap: "bg-slate-100 text-slate-700",
    sectionSurface:
      "bg-[linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))]",
    pill: "border-slate-200 bg-slate-50 text-slate-600",
  },
  blue: {
    dot: "bg-blue-500",
    text: "text-blue-700",
    progress: "bg-blue-500",
    track: "bg-blue-100",
    iconWrap: "bg-blue-100 text-blue-700",
    sectionSurface:
      "bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.12),transparent_46%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))]",
    pill: "border-blue-200 bg-blue-50 text-blue-700",
  },
  emerald: {
    dot: "bg-emerald-500",
    text: "text-emerald-700",
    progress: "bg-emerald-500",
    track: "bg-emerald-100",
    iconWrap: "bg-emerald-100 text-emerald-700",
    sectionSurface:
      "bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.14),transparent_46%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))]",
    pill: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  amber: {
    dot: "bg-amber-500",
    text: "text-amber-700",
    progress: "bg-amber-500",
    track: "bg-amber-100",
    iconWrap: "bg-amber-100 text-amber-700",
    sectionSurface:
      "bg-[radial-gradient(circle_at_top_left,rgba(245,158,11,0.16),transparent_46%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))]",
    pill: "border-amber-200 bg-amber-50 text-amber-700",
  },
  rose: {
    dot: "bg-rose-500",
    text: "text-rose-700",
    progress: "bg-rose-500",
    track: "bg-rose-100",
    iconWrap: "bg-rose-100 text-rose-700",
    sectionSurface:
      "bg-[radial-gradient(circle_at_top_left,rgba(244,63,94,0.16),transparent_46%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))]",
    pill: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

const iconMap: Record<DesktopDashboardIconKey, typeof Wallet> = {
  wallet: Wallet,
  "trending-up": TrendingUp,
  shield: ShieldCheck,
  "bar-chart": BarChart3,
  activity: Activity,
  landmark: Landmark,
};

function StatusLine({
  label,
  tone,
}: {
  label: string;
  tone: DesktopDashboardTone;
}) {
  const styles = toneStyles[tone];

  return (
    <div
      className={cn(
        "inline-flex items-start gap-2 text-xs font-medium sm:items-center sm:text-sm",
        styles.text,
      )}
    >
      <span
        className={cn("mt-1 h-2 w-2 shrink-0 rounded-full sm:mt-0", styles.dot)}
      />
      <span className="leading-5">{label}</span>
    </div>
  );
}

function getSectionGridClass(widgetCount: number) {
  if (widgetCount <= 1) {
    return "grid-cols-1";
  }

  if (widgetCount === 2) {
    return "grid-cols-1 md:grid-cols-2";
  }

  if (widgetCount === 3) {
    return "grid-cols-1 sm:grid-cols-2 min-[1366px]:grid-cols-3";
  }

  return "grid-cols-1 sm:grid-cols-2 min-[1366px]:grid-cols-4";
}

function WidgetCard({ widget }: { widget: DesktopDashboardWidget }) {
  const valueTone = widget.valueTone
    ? toneStyles[widget.valueTone].text
    : "text-slate-950";

  const cardClass =
    "h-full min-w-0 rounded-[20px] border border-slate-200/80 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.05),transparent_52%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.96))] p-4 shadow-[0_18px_45px_-34px_rgba(15,23,42,0.18)] backdrop-blur sm:rounded-[22px] sm:p-5";
  const valueClass =
    "mt-3 break-words text-[1.45rem] font-semibold leading-tight tracking-tight sm:text-[1.7rem] min-[1366px]:text-[1.9rem] min-[1920px]:text-[2.1rem]";

  if (widget.type === "metric") {
    return (
      <Card className={cardClass}>
        <div className="flex h-full min-w-0 flex-col">
          <p className="break-words text-sm leading-5 text-slate-600 xl:text-[15px]">
            {widget.title}
          </p>
          <p className={cn(valueClass, valueTone)}>{widget.value}</p>
          <div className="mt-auto space-y-2 pt-4">
            {widget.hint ? (
              <p className="text-xs leading-5 text-slate-500 sm:text-sm">
                {widget.hint}
              </p>
            ) : null}
            {widget.status ? (
              <StatusLine
                label={widget.status.label}
                tone={widget.status.tone}
              />
            ) : null}
          </div>
        </div>
      </Card>
    );
  }

  if (widget.type === "progress") {
    const progressStyles = toneStyles[widget.progress.tone];
    const progressWidth = Math.max(0, Math.min(widget.progress.percent, 100));

    return (
      <Card className={cardClass}>
        <div className="flex h-full min-w-0 flex-col">
          <p className="break-words text-sm leading-5 text-slate-600 xl:text-[15px]">
            {widget.title}
          </p>
          <p className={cn(valueClass, valueTone)}>{widget.value}</p>
          <div className="mt-auto space-y-2 pt-4">
            {widget.hint ? (
              <p className="text-xs leading-5 text-slate-500 sm:text-sm">
                {widget.hint}
              </p>
            ) : null}
            {widget.status ? (
              <StatusLine
                label={widget.status.label}
                tone={widget.status.tone}
              />
            ) : null}
            <div className={cn("mt-3 h-2 rounded-full", progressStyles.track)}>
              <div
                className={cn(
                  "h-2 rounded-full transition-all",
                  progressStyles.progress,
                )}
                style={{ width: `${progressWidth}%` }}
              />
            </div>
          </div>
        </div>
      </Card>
    );
  }

  if (widget.type === "breakdown") {
    return (
      <Card className={cardClass}>
        <div className="flex h-full min-w-0 flex-col">
          <p className="break-words text-sm leading-5 text-slate-600 xl:text-[15px]">
            {widget.title}
          </p>
          <p className={cn(valueClass, valueTone)}>{widget.value}</p>
          <div className="mt-auto space-y-3 border-t border-slate-200/80 pt-4">
            {widget.rows.map((row) => {
              const rowTone = row.tone
                ? toneStyles[row.tone].text
                : "text-slate-700";

              return (
                <div
                  key={`${widget.id}-${row.label}`}
                  className="flex flex-col gap-1.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className={cn("leading-5 text-slate-500", rowTone)}>
                    {row.label}
                  </span>
                  <span className={cn("font-medium sm:text-right", rowTone)}>
                    {row.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    );
  }

  const segments = widget.segments;

  return (
    <Card className={cardClass}>
      <div className="flex h-full min-w-0 flex-col">
        <p className="break-words text-sm leading-5 text-slate-600 xl:text-[15px]">
          {widget.title}
        </p>
        <p className={cn(valueClass, valueTone)}>{widget.value}</p>
        <div className="mt-auto pt-4">
          {widget.hint ? (
            <p className="text-xs leading-5 text-slate-500 sm:text-sm">
              {widget.hint}
            </p>
          ) : null}
          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-slate-200">
            {segments.map((segment) => (
              <div
                key={`${widget.id}-${segment.label}`}
                className={cn("h-full", toneStyles[segment.tone].progress)}
                style={{ width: `${segment.percent}%` }}
              />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-500 sm:text-xs">
            {segments.map((segment) => (
              <div
                key={`${widget.id}-${segment.label}-legend`}
                className="inline-flex items-center gap-2"
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    toneStyles[segment.tone].dot,
                  )}
                />
                <span>{segment.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function DesktopDashboardView({
  data,
}: {
  data: DesktopDashboardResponse;
}) {
  return (
    <div className="space-y-5 pb-12 pt-4 sm:space-y-6">
      <ReportHero
        eyebrow={data.eyebrow}
        title={data.title}
        description={data.subtitle}
        pills={
          <>
            <ReportPill
              icon={<CalendarRange className="h-4 w-4" />}
              label={data.periodLabel}
            />
            <ReportPill
              icon={<RefreshCw className="h-4 w-4" />}
              label={data.updatedLabel}
              accent="blue"
            />
            <ReportPill
              icon={<LayoutGrid className="h-4 w-4" />}
              label={`${data.sections.length} секции`}
            />
          </>
        }
      />

      <DesktopDashboardOverview data={data.overview} />

      <div className="space-y-5 sm:space-y-6">
        {data.sections.map((section) => {
          const Icon = iconMap[section.icon];
          const styles = toneStyles[section.tone];
          const gridClass = getSectionGridClass(section.widgets.length);

          return (
            <section key={section.id}>
              <Card className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.26)] backdrop-blur sm:rounded-[28px]">
                <div
                  className={cn(
                    "border-b border-slate-200/80 px-4 py-4 sm:px-5 sm:py-5 xl:px-6",
                    styles.sectionSurface,
                  )}
                >
                  <div className="flex flex-col gap-4 min-[1366px]:flex-row min-[1366px]:items-start min-[1366px]:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-start gap-3">
                        <span
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                            styles.iconWrap,
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </span>

                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                            Секция
                          </p>
                          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-950 sm:text-[1.35rem]">
                            {section.title}
                          </h2>
                        </div>
                      </div>

                      <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
                        {section.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 min-[1366px]:justify-end">
                      <div
                        className={cn(
                          "inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium",
                          styles.pill,
                        )}
                      >
                        {section.widgets.length} показателя
                      </div>

                      {section.isBlurred ? (
                        <div className="inline-flex items-center rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 backdrop-blur">
                          Скоро на платформе
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="relative p-4 sm:p-5 xl:p-6">
                  <div
                    className={cn(
                      "grid gap-3 transition duration-300 sm:gap-4",
                      gridClass,
                      section.isBlurred &&
                        "pointer-events-none select-none opacity-50 blur-[8px]",
                    )}
                  >
                    {section.widgets.map((widget) => (
                      <WidgetCard key={widget.id} widget={widget} />
                    ))}
                  </div>

                  {section.isBlurred ? (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 sm:p-6">
                      <div className="bg-white/92 max-w-lg rounded-[24px] border border-white/80 px-5 py-4 text-center shadow-[0_24px_60px_-32px_rgba(15,23,42,0.32)] backdrop-blur-xl sm:px-6">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                          Скоро
                        </p>
                        <p className="mt-2 text-lg font-semibold tracking-tight text-slate-950">
                          {section.overlayTitle ?? "В разработке"}
                        </p>
                        {section.overlayDescription ? (
                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            {section.overlayDescription}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </Card>
            </section>
          );
        })}
      </div>
    </div>
  );
}
