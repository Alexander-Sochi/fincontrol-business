import {
  Activity,
  BarChart3,
  Landmark,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";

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
  }
> = {
  slate: {
    dot: "bg-slate-400",
    text: "text-slate-600",
    progress: "bg-slate-400",
    track: "bg-slate-200",
    iconWrap: "bg-slate-200 text-slate-600",
  },
  blue: {
    dot: "bg-sky-500",
    text: "text-sky-700",
    progress: "bg-sky-500",
    track: "bg-sky-100",
    iconWrap: "bg-sky-100 text-sky-700",
  },
  emerald: {
    dot: "bg-lime-500",
    text: "text-lime-700",
    progress: "bg-lime-600",
    track: "bg-lime-100",
    iconWrap: "bg-lime-100 text-lime-700",
  },
  amber: {
    dot: "bg-amber-500",
    text: "text-amber-700",
    progress: "bg-amber-500",
    track: "bg-amber-100",
    iconWrap: "bg-amber-100 text-amber-700",
  },
  rose: {
    dot: "bg-rose-500",
    text: "text-rose-700",
    progress: "bg-rose-500",
    track: "bg-rose-100",
    iconWrap: "bg-rose-100 text-rose-700",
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
    <div className={cn("inline-flex items-center gap-2 text-sm", styles.text)}>
      <span className={cn("h-2 w-2 rounded-full", styles.dot)} />
      <span>{label}</span>
    </div>
  );
}

function getSectionGridClass(widgetCount: number) {
  if (widgetCount <= 1) {
    return "grid-cols-1";
  }

  if (widgetCount === 2) {
    return "md:grid-cols-2";
  }

  if (widgetCount === 3) {
    return "md:grid-cols-2 xl:grid-cols-3";
  }

  return "md:grid-cols-2 xl:grid-cols-4";
}

function WidgetCard({ widget }: { widget: DesktopDashboardWidget }) {
  const valueTone = widget.valueTone
    ? toneStyles[widget.valueTone].text
    : "text-slate-950";

  const cardClass =
    "h-full rounded-[20px] border border-[#e7e1d6] bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(249,247,241,0.98))] p-5 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.24)]";

  if (widget.type === "metric") {
    return (
      <Card className={cardClass}>
        <div className="flex h-full flex-col">
          <p className="text-[15px] leading-5 text-slate-700">{widget.title}</p>
          <p
            className={cn(
              "mt-3 text-[28px] font-semibold leading-tight tracking-tight md:text-[40px]",
              valueTone,
            )}
          >
            {widget.value}
          </p>
          <div className="mt-auto space-y-2 pt-4">
            {widget.hint ? (
              <p className="text-sm leading-5 text-slate-500">{widget.hint}</p>
            ) : null}
            {widget.status ? (
              <StatusLine label={widget.status.label} tone={widget.status.tone} />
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
        <div className="flex h-full flex-col">
          <p className="text-[15px] leading-5 text-slate-700">{widget.title}</p>
          <p
            className={cn(
              "mt-3 text-[28px] font-semibold leading-tight tracking-tight md:text-[40px]",
              valueTone,
            )}
          >
            {widget.value}
          </p>
          <div className="mt-auto space-y-2 pt-4">
            {widget.hint ? (
              <p className="text-sm leading-5 text-slate-500">{widget.hint}</p>
            ) : null}
            {widget.status ? (
              <StatusLine label={widget.status.label} tone={widget.status.tone} />
            ) : null}
            <div className={cn("h-2 rounded-full", progressStyles.track)}>
              <div
                className={cn("h-2 rounded-full", progressStyles.progress)}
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
        <div className="flex h-full flex-col">
          <p className="text-[15px] leading-5 text-slate-700">{widget.title}</p>
          <p
            className={cn(
              "mt-3 text-[28px] font-semibold leading-tight tracking-tight md:text-[40px]",
              valueTone,
            )}
          >
            {widget.value}
          </p>
          <div className="mt-auto space-y-3 border-t border-[#e8e2d8] pt-4">
            {widget.rows.map((row) => {
              const rowTone = row.tone
                ? toneStyles[row.tone].text
                : "text-slate-700";

              return (
                <div
                  key={`${widget.id}-${row.label}`}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <span className={cn("leading-5 text-slate-600", rowTone)}>
                    {row.label}
                  </span>
                  <span className={cn("font-medium", rowTone)}>{row.value}</span>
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
      <div className="flex h-full flex-col">
        <p className="text-[15px] leading-5 text-slate-700">{widget.title}</p>
        <p
          className={cn(
            "mt-3 text-[28px] font-semibold leading-tight tracking-tight md:text-[40px]",
            valueTone,
          )}
        >
          {widget.value}
        </p>
        <div className="mt-auto pt-4">
          {widget.hint ? (
            <p className="text-sm leading-5 text-slate-500">{widget.hint}</p>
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
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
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
    <div className="space-y-8 pb-12 pt-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-slate-950 md:text-[34px]">
            {data.title}
          </h1>
        </div>

        <div className="text-sm text-slate-500 md:pt-1 md:text-right">
          <span>{data.periodLabel}</span>
          <span className="mx-1.5">•</span>
          <span>{data.updatedLabel}</span>
        </div>
      </div>

      <div className="space-y-8">
        {data.sections.map((section, index) => {
          const Icon = iconMap[section.icon];
          const styles = toneStyles[section.tone];
          const gridClass = getSectionGridClass(section.widgets.length);

          return (
            <section
              key={section.id}
              className={cn(index > 0 && "border-t border-[#d7d0c3] pt-8")}
            >
              <div className="mb-4 flex items-center gap-2.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-md",
                    styles.iconWrap,
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>{section.title}</span>
              </div>

              <div className={cn("grid gap-4", gridClass)}>
                {section.widgets.map((widget) => (
                  <WidgetCard key={widget.id} widget={widget} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

