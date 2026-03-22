import {
  Activity,
  BarChart3,
  CalendarRange,
  Landmark,
  RefreshCcw,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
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
    badge: string;
    text: string;
    mutedText: string;
    dot: string;
    progress: string;
    track: string;
    sectionBadge: string;
    iconWrap: string;
    sectionHead: string;
  }
> = {
  slate: {
    badge: "bg-slate-100 text-slate-700",
    text: "text-slate-700",
    mutedText: "text-slate-500",
    dot: "bg-slate-400",
    progress: "bg-slate-500",
    track: "bg-slate-100",
    sectionBadge: "border-slate-200 bg-slate-50 text-slate-700",
    iconWrap: "bg-slate-100 text-slate-700",
    sectionHead:
      "bg-[radial-gradient(circle_at_top_left,_rgba(148,163,184,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))]",
  },
  blue: {
    badge: "bg-blue-50 text-blue-700",
    text: "text-blue-700",
    mutedText: "text-blue-600",
    dot: "bg-blue-500",
    progress: "bg-blue-500",
    track: "bg-blue-100",
    sectionBadge: "border-blue-200 bg-blue-50 text-blue-700",
    iconWrap: "bg-blue-100 text-blue-700",
    sectionHead:
      "bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))]",
  },
  emerald: {
    badge: "bg-emerald-50 text-emerald-700",
    text: "text-emerald-700",
    mutedText: "text-emerald-600",
    dot: "bg-emerald-500",
    progress: "bg-emerald-500",
    track: "bg-emerald-100",
    sectionBadge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    iconWrap: "bg-emerald-100 text-emerald-700",
    sectionHead:
      "bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))]",
  },
  amber: {
    badge: "bg-amber-50 text-amber-700",
    text: "text-amber-700",
    mutedText: "text-amber-600",
    dot: "bg-amber-500",
    progress: "bg-amber-500",
    track: "bg-amber-100",
    sectionBadge: "border-amber-200 bg-amber-50 text-amber-700",
    iconWrap: "bg-amber-100 text-amber-700",
    sectionHead:
      "bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))]",
  },
  rose: {
    badge: "bg-rose-50 text-rose-700",
    text: "text-rose-700",
    mutedText: "text-rose-600",
    dot: "bg-rose-500",
    progress: "bg-rose-500",
    track: "bg-rose-100",
    sectionBadge: "border-rose-200 bg-rose-50 text-rose-700",
    iconWrap: "bg-rose-100 text-rose-700",
    sectionHead:
      "bg-[radial-gradient(circle_at_top_left,_rgba(244,63,94,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))]",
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

const sectionsInDevelopment = new Set(["stability"]);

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
      className={cn("mt-2 inline-flex items-center gap-2 text-sm", styles.text)}
    >
      <span className={cn("h-2 w-2 rounded-full", styles.dot)} />
      <span>{label}</span>
    </div>
  );
}

function WidgetCard({ widget }: { widget: DesktopDashboardWidget }) {
  const valueTone = widget.valueTone
    ? toneStyles[widget.valueTone].text
    : "text-slate-950";

  if (widget.type === "metric") {
    return (
      <Card className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]">
        <p className="text-sm font-medium text-slate-500">{widget.title}</p>
        <p
          className={cn(
            "mt-3 text-[34px] font-semibold leading-none tracking-tight",
            valueTone,
          )}
        >
          {widget.value}
        </p>
        {widget.hint ? (
          <p className="mt-3 text-sm text-slate-500">{widget.hint}</p>
        ) : null}
        {widget.status ? (
          <StatusLine label={widget.status.label} tone={widget.status.tone} />
        ) : null}
      </Card>
    );
  }

  if (widget.type === "progress") {
    const progressStyles = toneStyles[widget.progress.tone];
    const progressWidth = Math.max(0, Math.min(widget.progress.percent, 100));

    return (
      <Card className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]">
        <p className="text-sm font-medium text-slate-500">{widget.title}</p>
        <p
          className={cn(
            "mt-3 text-[34px] font-semibold leading-none tracking-tight",
            valueTone,
          )}
        >
          {widget.value}
        </p>
        {widget.hint ? (
          <p className="mt-3 text-sm text-slate-500">{widget.hint}</p>
        ) : null}
        {widget.status ? (
          <StatusLine label={widget.status.label} tone={widget.status.tone} />
        ) : null}
        <div className={cn("mt-4 h-2 rounded-full", progressStyles.track)}>
          <div
            className={cn("h-2 rounded-full", progressStyles.progress)}
            style={{ width: `${progressWidth}%` }}
          />
        </div>
      </Card>
    );
  }

  if (widget.type === "breakdown") {
    return (
      <Card className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]">
        <p className="text-sm font-medium text-slate-500">{widget.title}</p>
        <p
          className={cn(
            "mt-3 text-[34px] font-semibold leading-none tracking-tight",
            valueTone,
          )}
        >
          {widget.value}
        </p>
        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
          {widget.rows.map((row) => {
            const rowTone = row.tone
              ? toneStyles[row.tone].text
              : "text-slate-700";

            return (
              <div
                key={`${widget.id}-${row.label}`}
                className="flex items-center justify-between gap-4 text-sm"
              >
                <span className={cn("text-slate-500", rowTone)}>
                  {row.label}
                </span>
                <span className={cn("font-medium", rowTone)}>{row.value}</span>
              </div>
            );
          })}
        </div>
      </Card>
    );
  }

  const segments = widget.segments;

  return (
    <Card className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]">
      <p className="text-sm font-medium text-slate-500">{widget.title}</p>
      <p
        className={cn(
          "mt-3 text-[34px] font-semibold leading-none tracking-tight",
          valueTone,
        )}
      >
        {widget.value}
      </p>
      {widget.hint ? (
        <p className="mt-3 text-sm text-slate-500">{widget.hint}</p>
      ) : null}
      <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-slate-100">
        {segments.map((segment) => (
          <div
            key={`${widget.id}-${segment.label}`}
            className={cn("h-full", toneStyles[segment.tone].progress)}
            style={{ width: `${segment.percent}%` }}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
        {segments.map((segment) => (
          <div
            key={`${widget.id}-${segment.label}-legend`}
            className="inline-flex items-center gap-2"
          >
            <span
              className={cn(
                "h-2.5 w-2.5 rounded-full",
                toneStyles[segment.tone].dot,
              )}
            />
            <span>
              {segment.label} {segment.percent}%
            </span>
          </div>
        ))}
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
    <div className="space-y-6 pb-12 pt-6">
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
              icon={<RefreshCcw className="h-4 w-4" />}
              label={data.updatedLabel}
              accent="blue"
            />
          </>
        }
      />

      <div className="space-y-6">
        {data.sections.map((section) => {
          const Icon = iconMap[section.icon];
          const styles = toneStyles[section.tone];
          const isInDevelopment = sectionsInDevelopment.has(section.id);
          const gridClass =
            section.widgets.length === 3
              ? "md:grid-cols-2 2xl:grid-cols-3"
              : "md:grid-cols-2 2xl:grid-cols-4";

          return (
            <Card
              key={section.id}
              className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur"
            >
              <div
                className={cn(
                  "border-b border-slate-200 px-6 py-6",
                  styles.sectionHead,
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="max-w-3xl">
                    <div className="inline-flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-11 w-11 items-center justify-center rounded-2xl",
                          styles.iconWrap,
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div
                        className={cn(
                          "rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.22em]",
                          styles.sectionBadge,
                        )}
                      >
                        {section.title}
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-6 text-slate-600">
                      {section.description}
                    </p>
                  </div>

                  {isInDevelopment ? (
                    <div className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-700">
                      В разработке
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="relative bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(241,245,249,0.66))] p-4 sm:p-6">
                <div
                  className={cn(
                    "grid gap-4 transition duration-200",
                    gridClass,
                    isInDevelopment && "pointer-events-none select-none blur-[7px]",
                  )}
                  aria-hidden={isInDevelopment}
                >
                  {section.widgets.map((widget) => (
                    <WidgetCard key={widget.id} widget={widget} />
                  ))}
                </div>

                {isInDevelopment ? (
                  <div className="absolute inset-0 flex items-center justify-center p-6">
                    <div className="max-w-md rounded-[28px] border border-white/70 bg-white/92 px-6 py-5 text-center shadow-[0_24px_60px_-32px_rgba(15,23,42,0.35)] backdrop-blur">
                      <div className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-700">
                        Скоро здесь
                      </div>
                      <p className="mt-4 text-lg font-semibold text-slate-950">
                        Блок устойчивости дорабатывается
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        Показываем структуру будущего раздела, а расчеты и
                        фактические показатели появятся после завершения
                        разработки.
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

