"use client";

import { useEffect, useMemo, useState } from "react";
import { format, isAfter, isBefore, isValid } from "date-fns";
import { ru } from "date-fns/locale";
import {
  AlertCircle,
  ArrowDownToLine,
  CalendarRange,
  CheckCircle2,
  Clock3,
  Database,
  FileSpreadsheet,
  Loader2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DATA_MONITORING_MARKETPLACES,
  type AvailablePeriod,
  type MarketplaceCode,
  type WbReportCode,
  WB_REPORTS_BY_CODE,
  getDefaultDataMonitoringDates,
  getMarketplaceReportOptions,
} from "@/lib/dataMonitoring";
import { fetchWbAvailablePeriod, fetchWbReportData } from "@/lib/reportsWb";
import { cn } from "@/lib/utils";

const DATE_LABEL_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const NUMBER_FORMATTER = new Intl.NumberFormat("ru-RU");

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message.trim()
    ? error.message.trim()
    : fallback;
}

function parsePeriodDate(value?: string | null) {
  if (!value) {
    return null;
  }

  const parsedDate = new Date(value);
  return isValid(parsedDate) ? parsedDate : null;
}

function formatPeriodDate(date: Date | null) {
  return date ? DATE_LABEL_FORMATTER.format(date) : "—";
}

function formatCount(value?: number | string | null) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return NUMBER_FORMATTER.format(value);
  }

  if (typeof value === "string" && value.trim()) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue)
      ? NUMBER_FORMATTER.format(numericValue)
      : value;
  }

  return "—";
}

function DateField({
  label,
  value,
  onSelect,
  disabled,
}: {
  label: string;
  value: Date | undefined;
  onSelect: (date: Date | undefined) => void;
  disabled?: { before: Date; after: Date };
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="h-12 w-full justify-start rounded-2xl border-slate-200 bg-white/95 px-4 text-left text-slate-900 shadow-sm hover:bg-slate-50"
        >
          <CalendarRange className="mr-3 h-4 w-4 text-blue-600" />
          <div className="flex flex-col items-start">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
              {label}
            </span>
            <span className="text-sm font-semibold">
              {value
                ? format(value, "dd.MM.yyyy", { locale: ru })
                : "Выберите дату"}
            </span>
          </div>
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-auto rounded-[24px] border-slate-200 bg-white/95 p-0 shadow-[0_28px_60px_-36px_rgba(15,23,42,0.35)]"
      >
        <Calendar
          mode="single"
          selected={value}
          onSelect={onSelect}
          locale={ru}
          disabled={disabled}
        />
      </PopoverContent>
    </Popover>
  );
}

export default function DataMonitoringClient() {
  const defaultDates = useMemo(() => getDefaultDataMonitoringDates(), []);
  const [marketplace, setMarketplace] = useState<MarketplaceCode>("wb");
  const [selectedReport, setSelectedReport] = useState<WbReportCode>("salesReport");
  const [startDate, setStartDate] = useState<Date | undefined>(
    defaultDates.startDate,
  );
  const [endDate, setEndDate] = useState<Date | undefined>(defaultDates.endDate);
  const [availablePeriod, setAvailablePeriod] = useState<AvailablePeriod | null>(
    null,
  );
  const [periodLoading, setPeriodLoading] = useState(false);
  const [periodError, setPeriodError] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastDownloadedAt, setLastDownloadedAt] = useState<Date | null>(null);

  const reportOptions = useMemo(
    () => getMarketplaceReportOptions(marketplace),
    [marketplace],
  );
  const currentReport = WB_REPORTS_BY_CODE[selectedReport];
  const availableFrom = parsePeriodDate(availablePeriod?.minDate);
  const availableTo = parsePeriodDate(availablePeriod?.maxDate);
  const calendarDisabled =
    availableFrom && availableTo
      ? { before: availableFrom, after: availableTo }
      : undefined;
  const periodLabel =
    availableFrom && availableTo
      ? `${formatPeriodDate(availableFrom)} - ${formatPeriodDate(availableTo)}`
      : periodLoading
        ? "Обновляем..."
        : periodError
          ? "Ошибка"
          : "Нет данных";
  const selectedRangeWarning = Boolean(
    availableFrom &&
      availableTo &&
      ((startDate && isBefore(startDate, availableFrom)) ||
        (endDate && isAfter(endDate, availableTo))),
  );
  const fileName =
    startDate && endDate
      ? `wb_${selectedReport}_${format(startDate, "yyyy-MM-dd")}_to_${format(endDate, "yyyy-MM-dd")}.xlsx`
      : "wb_{reportCode}_{dateFrom}_to_{dateTo}.xlsx";

  useEffect(() => {
    const firstReport = reportOptions.find((option) => !option.disabled);

    if (!firstReport) {
      return;
    }

    setSelectedReport(firstReport.value as WbReportCode);
    setAvailablePeriod(null);
    setPeriodError(null);
  }, [marketplace, reportOptions]);

  useEffect(() => {
    if (marketplace !== "wb") {
      return;
    }

    const controller = new AbortController();

    const loadAvailablePeriod = async () => {
      setPeriodLoading(true);
      setPeriodError(null);
      setAvailablePeriod(null);

      try {
        const period = await fetchWbAvailablePeriod(
          selectedReport,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setAvailablePeriod(period);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setPeriodError(
            getErrorMessage(error, "Не удалось загрузить доступный период."),
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setPeriodLoading(false);
        }
      }
    };

    void loadAvailablePeriod();

    return () => controller.abort();
  }, [marketplace, selectedReport]);

  const handleMarketplaceChange = (nextMarketplace: MarketplaceCode) => {
    if (nextMarketplace === marketplace) {
      return;
    }

    const config = DATA_MONITORING_MARKETPLACES.find(
      (item) => item.value === nextMarketplace,
    );

    if (!config?.enabled) {
      toast.info("Ozon в разработке", {
        description:
          "В source UI раздел есть, но рабочий API-контракт для MVP не реализован.",
      });
      return;
    }

    setMarketplace(nextMarketplace);
    setExportError(null);
  };

  const handleExport = async () => {
    if (!startDate || !endDate) {
      const message = "Выберите дату начала и дату окончания периода.";
      setExportError(message);
      toast.error("Экспорт не выполнен", { description: message });
      return;
    }

    if (isAfter(startDate, endDate)) {
      const message = "Дата начала периода не может быть позже даты окончания.";
      setExportError(message);
      toast.error("Экспорт не выполнен", { description: message });
      return;
    }

    setExportLoading(true);
    setExportError(null);

    try {
      const dateFrom = format(startDate, "yyyy-MM-dd");
      const dateTo = format(endDate, "yyyy-MM-dd");
      const rows = await fetchWbReportData(selectedReport, dateFrom, dateTo);

      if (!rows.length) {
        throw new Error("За выбранный период нет данных для выгрузки.");
      }

      const XLSX = await import("xlsx");
      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, selectedReport);
      XLSX.writeFile(workbook, fileName);

      setLastDownloadedAt(new Date());
      toast.success("Excel-файл готов", { description: fileName });
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Не удалось сформировать Excel-файл.",
      );

      setExportError(message);
      toast.error("Экспорт не выполнен", { description: message });
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <ReportHero
        eyebrow="Marketplace reports"
        title="Выгрузка отчетов marketplace в Excel"
        description="Маршрут /reports/data-monitoring исторически назывался мониторингом данных, но фактически это сервис экспорта отчетов Wildberries. Выгрузка идет через внутренний Next.js BFF и текущую авторизацию платформы."
        pills={
          <>
            <ReportPill icon={<ShieldCheck className="h-4 w-4" />} label="WB MVP готов" />
            <ReportPill
              icon={<FileSpreadsheet className="h-4 w-4" />}
              label="Реальный .xlsx"
              accent="blue"
            />
            <ReportPill
              icon={<Clock3 className="h-4 w-4" />}
              label="Ozon в разработке"
              accent="amber"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Текущий отчет"
          value={currentReport.label}
          description={currentReport.routeSegment}
          icon={<Database className="h-5 w-5" />}
          tone="emerald"
        />
        <ReportMetricCard
          label="Доступный период"
          value={periodLabel}
          description={
            periodError
              ? periodError
              : `Записей: ${formatCount(availablePeriod?.countRecords)}`
          }
          icon={<CalendarRange className="h-5 w-5" />}
          tone={periodError ? "rose" : "slate"}
        />
        <ReportMetricCard
          label="Формат выгрузки"
          value=".xlsx"
          description="Имя файла строится по marketplace, reportCode и датам."
          icon={<FileSpreadsheet className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Последняя выгрузка"
          value={lastDownloadedAt ? format(lastDownloadedAt, "HH:mm") : "Еще не было"}
          description={
            lastDownloadedAt
              ? DATE_LABEL_FORMATTER.format(lastDownloadedAt)
              : "Скачайте первый Excel по выбранному отчету."
          }
          icon={<ArrowDownToLine className="h-5 w-5" />}
          tone="amber"
        />
      </ReportMetricsGrid>

      <Card className="overflow-hidden rounded-[32px] border border-slate-200/70 bg-white/90 shadow-[0_28px_80px_-36px_rgba(15,23,42,0.3)]">
        <div className="grid gap-5 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.12),transparent_36%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.96))] px-4 py-5 md:px-6 xl:grid-cols-[1.05fr_0.95fr]">
          <section className="space-y-5 rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_18px_48px_-34px_rgba(15,23,42,0.28)]">
            <div className="grid gap-3 md:grid-cols-2">
              {DATA_MONITORING_MARKETPLACES.map((item) => {
                const active = item.value === marketplace;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleMarketplaceChange(item.value)}
                    disabled={!item.enabled}
                    className={cn(
                      "flex min-h-[124px] flex-col justify-between rounded-[24px] border px-4 py-4 text-left transition-all",
                      active
                        ? "border-blue-500 bg-[linear-gradient(180deg,rgba(239,246,255,0.95),rgba(219,234,254,0.85))] shadow-[0_18px_38px_-28px_rgba(37,99,235,0.45)]"
                        : "border-slate-200 bg-slate-50/80 hover:border-slate-300 hover:bg-white",
                      !item.enabled
                        ? "cursor-not-allowed border-dashed bg-slate-50/60 shadow-none hover:bg-slate-50/60"
                        : "",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-base font-semibold text-slate-900">
                          {item.label}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {item.description}
                        </div>
                      </div>

                      {!item.enabled ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                          <LockKeyhole className="h-3.5 w-3.5" />
                          В разработке
                        </span>
                      ) : active ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Активно
                        </span>
                      ) : null}
                    </div>

                    <div className="rounded-2xl border border-white/70 bg-white/80 px-3 py-2 text-xs text-slate-500">
                      {item.enabled
                        ? "Смена marketplace сбрасывает отчет на первый доступный и обновляет период."
                        : "Оставлено видимым по source, но без выдуманного API."}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Отчет Wildberries
              </label>

              <Select
                value={selectedReport}
                onValueChange={(value) => {
                  setSelectedReport(value as WbReportCode);
                  setExportError(null);
                }}
              >
                <SelectTrigger className="h-12 rounded-2xl border-slate-200 bg-white/95 px-4 text-left text-sm font-medium text-slate-900 shadow-sm">
                  <SelectValue placeholder="Выберите отчет" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-slate-200 bg-white/95 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]">
                  {reportOptions.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      disabled={option.disabled}
                      className="rounded-xl py-2.5"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <p className="text-sm text-slate-500">{currentReport.description}</p>
            </div>

            <div
              className={cn(
                "rounded-[24px] border px-4 py-4",
                periodLoading
                  ? "border-blue-200 bg-blue-50/70"
                  : periodError
                    ? "border-rose-200 bg-rose-50/70"
                    : availableFrom && availableTo
                      ? "border-emerald-200 bg-emerald-50/75"
                      : "border-amber-200 bg-amber-50/75",
              )}
            >
              {periodLoading ? (
                <div className="flex items-center gap-3 text-sm text-blue-800">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Загружаем доступный период...
                </div>
              ) : periodError ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
                    <AlertCircle className="h-4 w-4" />
                    Не удалось обновить период
                  </div>
                  <p className="text-sm text-rose-700/90">{periodError}</p>
                </div>
              ) : availableFrom && availableTo ? (
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-emerald-900">
                    {formatPeriodDate(availableFrom)} - {formatPeriodDate(availableTo)}
                  </div>
                  <div className="text-sm text-emerald-800/90">
                    Записей в backend: {formatCount(availablePeriod?.countRecords)}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-amber-900">
                  Backend не вернул доступный диапазон. Экспорт остается доступен,
                  но риск пустой выгрузки выше.
                </div>
              )}
            </div>
          </section>

          <section className="space-y-5 rounded-[28px] border border-slate-200/80 bg-[radial-gradient(circle_at_top_right,rgba(15,23,42,0.08),transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.98))] p-5 shadow-[0_18px_48px_-34px_rgba(15,23,42,0.28)]">
            <div className="grid gap-3 md:grid-cols-2">
              <DateField
                label="Дата начала"
                value={startDate}
                onSelect={setStartDate}
                disabled={calendarDisabled}
              />
              <DateField
                label="Дата окончания"
                value={endDate}
                onSelect={setEndDate}
                disabled={calendarDisabled}
              />
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-white/85 px-4 py-4">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Имя файла
              </div>
              <div className="mt-2 break-all text-sm font-semibold text-slate-900">
                {fileName}
              </div>
            </div>

            {selectedRangeWarning ? (
              <div className="rounded-[22px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Выбранные даты выходят за доступный период отчета. Экспорт может
                завершиться сообщением о пустых данных.
              </div>
            ) : (
              <div className="rounded-[22px] border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-600">
                Даты по умолчанию выставлены на 1 и 2 число предыдущего месяца,
                как в source-проекте.
              </div>
            )}

            <Button
              type="button"
              onClick={handleExport}
              disabled={exportLoading}
              className="h-12 w-full rounded-2xl bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] text-sm font-semibold text-white shadow-[0_18px_40px_-28px_rgba(30,58,138,0.6)] hover:opacity-95"
            >
              {exportLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Формируем Excel...
                </>
              ) : (
                <>
                  <ArrowDownToLine className="mr-2 h-4 w-4" />
                  Экспортировать в Excel
                </>
              )}
            </Button>

            {exportError ? (
              <div className="rounded-[22px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {exportError}
              </div>
            ) : (
              <div className="rounded-[22px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                Экспорт идет через внутренний BFF, а пустой ответ не превращается
                в пустой файл.
              </div>
            )}
          </section>
        </div>
      </Card>
    </div>
  );
}
