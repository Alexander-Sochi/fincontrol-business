"use client";

import { useEffect, useMemo, useState } from "react";
import { format, isAfter, isBefore, isValid } from "date-fns";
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
import DatePicker from "@/components/DatePicker/DatePicker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  hasWbAvailablePeriod,
  isWbBackendXlsxReportCode,
  isWbSingleDateReportCode,
} from "@/lib/dataMonitoring";
import {
  downloadWbReportFile,
  fetchWbAvailablePeriod,
  fetchWbReportData,
} from "@/lib/reportsWb";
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

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 0);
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
    <div className="space-y-1.5">
      <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
        {label}
      </label>
      <DatePicker
        aria-label={label}
        field={{
          value,
          onChange: (date) => onSelect(date ?? undefined),
        }}
        disabled={disabled}
        buttonClassName="h-12 w-full rounded-2xl bg-white/95 px-4 text-sm font-semibold sm:w-full"
      />
    </div>
  );
}

export default function DataMonitoringClient() {
  const defaultDates = useMemo(() => getDefaultDataMonitoringDates(), []);
  const [marketplace, setMarketplace] = useState<MarketplaceCode>("wb");
  const [selectedReport, setSelectedReport] =
    useState<WbReportCode>("salesReport");
  const [startDate, setStartDate] = useState<Date | undefined>(
    defaultDates.startDate,
  );
  const [endDate, setEndDate] = useState<Date | undefined>(
    defaultDates.endDate,
  );
  const [availablePeriod, setAvailablePeriod] =
    useState<AvailablePeriod | null>(null);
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
  const isBackendXlsxReport = isWbBackendXlsxReportCode(selectedReport);
  const isSingleDateReport = isWbSingleDateReportCode(selectedReport);
  const shouldLoadAvailablePeriod = hasWbAvailablePeriod(selectedReport);
  const availableFrom = parsePeriodDate(availablePeriod?.minDate);
  const availableTo = parsePeriodDate(availablePeriod?.maxDate);
  const calendarDisabled =
    shouldLoadAvailablePeriod && availableFrom && availableTo
      ? { before: availableFrom, after: availableTo }
      : undefined;
  const periodLabel = !shouldLoadAvailablePeriod
    ? "Данные из базы"
    : availableFrom && availableTo
      ? `${formatPeriodDate(availableFrom)} - ${formatPeriodDate(availableTo)}`
      : periodLoading
        ? "Проверяем..."
        : periodError
          ? "Ошибка"
          : "Пока нет данных";
  const selectedRangeWarning = Boolean(
    !isSingleDateReport &&
      availableFrom &&
      availableTo &&
      ((startDate && isBefore(startDate, availableFrom)) ||
        (endDate && isAfter(endDate, availableTo))),
  );
  const fileName = isBackendXlsxReport
    ? startDate
      ? `wb_stock_history_<клиент>_${format(startDate, "yyyy-MM-dd")}.xlsx`
      : "wb_stock_history_<клиент>_<date>.xlsx"
    : startDate && endDate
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
    if (marketplace !== "wb" || !shouldLoadAvailablePeriod) {
      setPeriodLoading(false);
      setPeriodError(null);
      setAvailablePeriod(null);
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
  }, [marketplace, selectedReport, shouldLoadAvailablePeriod]);

  const handleMarketplaceChange = (nextMarketplace: MarketplaceCode) => {
    if (nextMarketplace === marketplace) {
      return;
    }

    const config = DATA_MONITORING_MARKETPLACES.find(
      (item) => item.value === nextMarketplace,
    );

    if (!config?.enabled) {
      toast.info("Скоро добавим Ozon", {
        description: "Пока выгрузка доступна только для Wildberries.",
      });
      return;
    }

    setMarketplace(nextMarketplace);
    setExportError(null);
  };

  const handleExport = async () => {
    const effectiveEndDate = isSingleDateReport ? startDate : endDate;

    if (!startDate || !effectiveEndDate) {
      const message = isSingleDateReport
        ? "Выберите дату отчёта."
        : "Выберите дату начала и дату окончания периода.";
      setExportError(message);
      toast.error("Экспорт не выполнен", { description: message });
      return;
    }

    if (!isSingleDateReport && isAfter(startDate, effectiveEndDate)) {
      const message = "Дата начала периода не может быть позже даты окончания.";
      setExportError(message);
      toast.error("Экспорт не выполнен", { description: message });
      return;
    }

    setExportLoading(true);
    setExportError(null);

    try {
      const dateFrom = format(startDate, "yyyy-MM-dd");
      const dateTo = format(effectiveEndDate, "yyyy-MM-dd");

      if (isBackendXlsxReport) {
        const file = await downloadWbReportFile(
          selectedReport,
          dateFrom,
          dateTo,
        );
        const { removeExcelBrandingFromBlob } = await import(
          "@/lib/excelBranding"
        );
        const cleanBlob = await removeExcelBrandingFromBlob(file.blob);

        downloadBlob(cleanBlob, file.fileName);
        setLastDownloadedAt(new Date());
        toast.success("Файл готов", { description: file.fileName });
        return;
      }

      const rows = await fetchWbReportData(selectedReport, dateFrom, dateTo);

      if (!rows.length) {
        throw new Error("За выбранный период нет данных для выгрузки.");
      }

      const { createBrandedWorkbookFromJson, writeBrandedWorkbook } =
        await import("@/lib/excelBranding");
      const workbook = createBrandedWorkbookFromJson(rows, selectedReport, {
        props: {
          Title: currentReport.label,
          Subject: `${currentReport.label}: ${dateFrom} - ${dateTo}`,
        },
      });

      await writeBrandedWorkbook(workbook, fileName);

      setLastDownloadedAt(new Date());
      toast.success("Файл готов", { description: fileName });
    } catch (error) {
      const message = getErrorMessage(error, "Не удалось подготовить файл.");

      setExportError(message);
      toast.error("Экспорт не выполнен", { description: message });
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <ReportHero
        eyebrow="Отчеты Wildberries"
        title="Скачайте отчет в Excel"
        description="Выберите отчет и даты, чтобы сразу получить готовый файл."
        pills={
          <>
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label="9 отчетов"
            />
            <ReportPill
              icon={<FileSpreadsheet className="h-4 w-4" />}
              label="Готовый Excel"
              accent="blue"
            />
            <ReportPill
              icon={<Clock3 className="h-4 w-4" />}
              label="Ozon скоро"
              accent="amber"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Выбранный отчет"
          value={currentReport.label}
          description="Можно сменить в один клик."
          icon={<Database className="h-5 w-5" />}
          tone="emerald"
        />
        <ReportMetricCard
          label="Доступный период"
          value={periodLabel}
          description={
            !shouldLoadAvailablePeriod
              ? "Отчёт собирается из подготовленного snapshot в WildberriesApi."
              : periodError
                ? periodError
                : `Записей: ${formatCount(availablePeriod?.countRecords)}`
          }
          icon={<CalendarRange className="h-5 w-5" />}
          tone={periodError ? "rose" : "slate"}
        />
        <ReportMetricCard
          label="Формат файла"
          value=".xlsx"
          description="Файл сразу готов к работе."
          icon={<FileSpreadsheet className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Последняя выгрузка"
          value={
            lastDownloadedAt ? format(lastDownloadedAt, "HH:mm") : "Еще не было"
          }
          description={
            lastDownloadedAt
              ? DATE_LABEL_FORMATTER.format(lastDownloadedAt)
              : "Здесь появится время скачивания."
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
                          <LockKeyhole className="h-3.5 w-3.5" />В разработке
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
                        ? "Выберите площадку для выгрузки."
                        : "Раздел появится позже."}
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

              <p className="text-sm text-slate-500">
                {currentReport.description}
              </p>
            </div>

            <div
              className={cn(
                "rounded-[24px] border px-4 py-4",
                !shouldLoadAvailablePeriod
                  ? "border-slate-200 bg-slate-50/80"
                  : periodLoading
                    ? "border-blue-200 bg-blue-50/70"
                    : periodError
                      ? "border-rose-200 bg-rose-50/70"
                      : availableFrom && availableTo
                        ? "border-emerald-200 bg-emerald-50/75"
                        : "border-amber-200 bg-amber-50/75",
              )}
            >
              {!shouldLoadAvailablePeriod ? (
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-slate-900">
                    Подготовленные данные WildberriesApi
                  </div>
                  <div className="text-sm text-slate-600">
                    Если snapshot за дату ещё не загружен, сервис сразу вернёт
                    понятное сообщение.
                  </div>
                </div>
              ) : periodLoading ? (
                <div className="flex items-center gap-3 text-sm text-blue-800">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Проверяем доступные даты...
                </div>
              ) : periodError ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
                    <AlertCircle className="h-4 w-4" />
                    Не получилось загрузить даты
                  </div>
                  <p className="text-sm text-rose-700/90">{periodError}</p>
                </div>
              ) : availableFrom && availableTo ? (
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-emerald-900">
                    {formatPeriodDate(availableFrom)} -{" "}
                    {formatPeriodDate(availableTo)}
                  </div>
                  <div className="text-sm text-emerald-800/90">
                    Записей: {formatCount(availablePeriod?.countRecords)}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-amber-900">
                  Пока нет информации по доступным датам.
                </div>
              )}
            </div>
          </section>

          <section className="space-y-5 rounded-[28px] border border-slate-200/80 bg-[radial-gradient(circle_at_top_right,rgba(15,23,42,0.08),transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.98))] p-5 shadow-[0_18px_48px_-34px_rgba(15,23,42,0.28)]">
            <div
              className={cn(
                "grid gap-3",
                isSingleDateReport ? "md:grid-cols-1" : "md:grid-cols-2",
              )}
            >
              <DateField
                label={isSingleDateReport ? "Дата отчёта" : "Дата начала"}
                value={startDate}
                onSelect={(date) => {
                  setStartDate(date);
                  if (isSingleDateReport) {
                    setEndDate(date);
                  }
                }}
                disabled={calendarDisabled}
              />
              {!isSingleDateReport ? (
                <DateField
                  label="Дата окончания"
                  value={endDate}
                  onSelect={setEndDate}
                  disabled={calendarDisabled}
                />
              ) : null}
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
                Выбранные даты выходят за доступный период. Файл может оказаться
                пустым.
              </div>
            ) : isSingleDateReport ? (
              <div className="rounded-[22px] border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-600">
                Excel собирается из snapshot остатков, который WildberriesApi
                загружает в свою базу по расписанию.
              </div>
            ) : (
              <div className="rounded-[22px] border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-600">
                По умолчанию стоят 1 и 2 число прошлого месяца.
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
                  Готовим файл...
                </>
              ) : (
                <>
                  <ArrowDownToLine className="mr-2 h-4 w-4" />
                  Скачать Excel
                </>
              )}
            </Button>

            {exportError ? (
              <div className="rounded-[22px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {exportError}
              </div>
            ) : isSingleDateReport ? (
              <div className="rounded-[22px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                Готовый Excel формируется на сервере и скачивается сразу после
                подготовки.
              </div>
            ) : (
              <div className="rounded-[22px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                Если за период нет данных, пустой файл не скачивается.
              </div>
            )}
          </section>
        </div>
      </Card>
    </div>
  );
}
