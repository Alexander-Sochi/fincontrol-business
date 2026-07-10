"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Boxes,
  CalendarRange,
  Columns3,
  FileSpreadsheet,
  ScanSearch,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import AccordionFilters from "@/components/AccordionFilters/AccordionFilters";
import DateRangeFilter from "@/components/DateRange/DateRangeFilter";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import ABCTable from "@/components/Tables/ABC/ABC";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fetchABC, fetchABCWithDate } from "@/lib/abc";
import { exportABCReportToExcel } from "@/lib/abcExcelExport";
import {
  ABC_COLUMN_LABELS,
  DEFAULT_ABC_COLUMN_VISIBILITY,
  getABCReportTypeLabel,
} from "@/lib/abcReportConfig";
import { formatCurrency } from "@/lib/utils";
import {
  type ABCGeneralTotals,
  type Abc,
  type FiltersABC,
} from "@/types/types";
import { toast } from "sonner";
import Filters from "./Filters/Filters";

const DATE_LABEL_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const NUMBER_FORMATTER = new Intl.NumberFormat("ru-RU");

const EMPTY_TOTALS: ABCGeneralTotals = {
  GeneralRetailPrice: 0,
  GeneralRetailAmount: 0,
  GeneralSuccessfulSales: 0,
  GeneralLogistic: 0,
  GeneralCommissionPercent: 0,
  GeneralAcquiring: 0,
  GeneralPaidStorage: 0,
  GeneralMarginBeforeAdvertising: 0,
};

const getPeriodLabel = (dateFrom: Date | null, dateTo: Date | null) => {
  if (!dateFrom || !dateTo) {
    return "Прошлый полный месяц";
  }

  return `${DATE_LABEL_FORMATTER.format(dateFrom)} - ${DATE_LABEL_FORMATTER.format(
    dateTo,
  )}`;
};

const getDefaultABCDateRange = () => {
  const previousMonth = subMonths(new Date(), 1);

  return {
    dateFrom: startOfMonth(previousMonth),
    dateTo: endOfMonth(previousMonth),
  };
};

const sumBy = (
  items: Abc[],
  selector: (item: Abc) => number | null | undefined,
) => items.reduce((total, item) => total + (selector(item) ?? 0), 0);

const formatInteger = (value: number) =>
  NUMBER_FORMATTER.format(Math.round(value));

export default function ABC() {
  const [data, setData] = useState<Abc[]>([]);
  const [totals, setTotals] = useState<ABCGeneralTotals>(EMPTY_TOTALS);
  const [isLoading, setIsLoading] = useState(true);
  const [defaultDateRange] = useState(() => getDefaultABCDateRange());
  const [dateRange, setDateRange] = useState<{
    dateFrom: Date | null;
    dateTo: Date | null;
  }>(() => defaultDateRange);
  const [filters, setFilters] = useState<FiltersABC>({
    tax: "0",
    kpiManager: "0",
    reportType: "Barcode",
    isUnit: false,
    source: "wildberries",
  });
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >(DEFAULT_ABC_COLUMN_VISIBILITY);

  const { dateFrom, dateTo } = dateRange;
  const {
    tax,
    kpiManager,
    reportType,
    isUnit,
    source = "wildberries",
  } = filters;

  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        setIsLoading(true);

        const safeFilters = {
          tax: tax ?? "0",
          kpiManager: kpiManager ?? "0",
          isUnit: isUnit ?? false,
          source,
        };

        const response =
          dateFrom && dateTo
            ? await fetchABCWithDate(
                reportType,
                format(dateFrom, "yyyy-MM-dd"),
                format(dateTo, "yyyy-MM-dd"),
                safeFilters,
                controller.signal,
              )
            : await fetchABC(reportType, safeFilters, controller.signal);

        if (controller.signal.aborted) {
          return;
        }

        setData(response?.Items ?? []);
        setTotals(response?.Totals ?? EMPTY_TOTALS);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        console.error(error);
        toast.error("Не удалось загрузить данные ABC-отчета");
        setData([]);
        setTotals(EMPTY_TOTALS);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void fetchData();

    return () => controller.abort();
  }, [dateFrom, dateTo, tax, kpiManager, reportType, isUnit, source]);

  const visibleColumnsCount = useMemo(
    () =>
      Object.values(columnVisibility).filter((value) => value !== false).length,
    [columnVisibility],
  );

  const periodLabel = useMemo(
    () => getPeriodLabel(dateFrom, dateTo),
    [dateFrom, dateTo],
  );

  const reportTypeLabel = useMemo(
    () => getABCReportTypeLabel(reportType),
    [reportType],
  );

  const modeLabel = isUnit ? "Поштучный режим" : "Сводный режим";
  const sourceLabel = source === "ozon" ? "Ozon" : "Wildberries";
  const assistantQuery = useMemo(() => {
    const params = new URLSearchParams({
      context: "abc",
      source,
      reportType,
      tax: tax ?? "0",
      kpiManager: kpiManager ?? "0",
      isUnit: String(isUnit ?? false),
    });

    if (dateFrom && dateTo) {
      params.set("dateFrom", format(dateFrom, "yyyy-MM-dd"));
      params.set("dateTo", format(dateTo, "yyyy-MM-dd"));
    }

    return params.toString();
  }, [dateFrom, dateTo, isUnit, kpiManager, reportType, source, tax]);

  const fallbackRevenue = useMemo(
    () =>
      sumBy(
        data,
        (item) => item.retailPriceSum ?? item.revenueSales ?? item.retailAmount,
      ),
    [data],
  );
  const fallbackMargin = useMemo(
    () =>
      sumBy(data, (item) => item.marginBeforeAdvertising ?? item.finalMargin),
    [data],
  );
  const fallbackSales = useMemo(
    () => sumBy(data, (item) => item.successfulSales),
    [data],
  );

  const handleExport = async () => {
    try {
      await exportABCReportToExcel({
        items: data,
        totals,
        filters,
        columnVisibility,
        dateFrom,
        dateTo,
        periodLabel,
        reportTypeLabel,
        modeLabel,
      });

      toast.success("ABC-отчет скачан в Excel");
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Не удалось подготовить Excel-файл.";

      toast.error("Экспорт не выполнен", { description: message });
    }
  };

  return (
    <div className="space-y-6">
      <ReportHero
        eyebrow="ABC-отчет"
        title="ABC-анализ ассортимента"
        description="Выручка, маржа и итоговые категории товаров в одном современном отчете по ассортименту."
        pills={
          <>
            <ReportPill
              icon={<CalendarRange className="h-4 w-4" />}
              label={`Период: ${periodLabel}`}
            />
            <ReportPill
              icon={<ScanSearch className="h-4 w-4" />}
              label={`${sourceLabel}: ${reportTypeLabel}`}
              accent="blue"
            />
            <ReportPill
              icon={<Columns3 className="h-4 w-4" />}
              label={`Колонки: ${visibleColumnsCount}`}
              accent="emerald"
            />
          </>
        }
      />

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          asChild
          variant="outline"
          className="h-10 rounded-2xl border-blue-200 bg-white/80 text-blue-900 shadow-sm hover:bg-blue-50 hover:text-blue-950"
        >
          <Link href={`/ai-financier?${assistantQuery}`}>
            <Sparkles className="mr-2 h-4 w-4" />
            Спросить AI по ABC
          </Link>
        </Button>
      </div>

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Позиции в выборке"
          value={formatInteger(data.length)}
          description={`Источник: ${sourceLabel}`}
          icon={<Boxes className="h-5 w-5" />}
          tone="slate"
        />
        <ReportMetricCard
          label="Розничная выручка"
          value={formatCurrency(totals.GeneralRetailPrice || fallbackRevenue)}
          description={`Период: ${periodLabel}`}
          icon={<BarChart3 className="h-5 w-5" />}
          tone="emerald"
        />
        <ReportMetricCard
          label="Маржа до рекламы"
          value={formatCurrency(
            totals.GeneralMarginBeforeAdvertising || fallbackMargin,
          )}
          description="Общий результат по выбранной выборке"
          icon={<TrendingUp className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Успешные продажи"
          value={formatInteger(totals.GeneralSuccessfulSales || fallbackSales)}
          description={modeLabel}
          icon={<ScanSearch className="h-5 w-5" />}
          tone="amber"
        />
      </ReportMetricsGrid>

      <Card className="overflow-hidden rounded-[32px] border border-slate-200/70 bg-white/90 shadow-[0_28px_80px_-36px_rgba(15,23,42,0.3)]">
        <div className="border-b border-slate-200/70 bg-white/80 px-3 py-2 md:px-4">
          <AccordionFilters>
            <div className="grid gap-4 2xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
              <section className="space-y-4 rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_18px_48px_-34px_rgba(15,23,42,0.28)]">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  <CalendarRange className="h-4 w-4" />
                  Период анализа
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Выберите диапазон дат
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    По умолчанию выбран прошлый полный месяц. Измените даты,
                    если нужен другой период анализа.
                  </p>
                </div>

                <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-1.5">
                  <DateRangeFilter
                    initialDateFrom={defaultDateRange.dateFrom}
                    initialDateTo={defaultDateRange.dateTo}
                    initialPreset="lastMonth"
                    onDateRangeChange={(nextDateFrom, nextDateTo) =>
                      setDateRange({
                        dateFrom: nextDateFrom,
                        dateTo: nextDateTo,
                      })
                    }
                  />
                  <p className="px-2 pb-2 text-xs font-medium text-slate-600">
                    {isLoading ? "Выполняется запрос" : "Запрос выполнен"} за
                    период: {periodLabel}
                  </p>
                </div>
              </section>

              <Filters
                onFiltersChange={setFilters}
                onColumnsChange={setColumnVisibility}
                availableColumns={ABC_COLUMN_LABELS}
                defaultVisibleColumns={DEFAULT_ABC_COLUMN_VISIBILITY}
              />
            </div>
          </AccordionFilters>
        </div>

        <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.12),transparent_40%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-4 py-5 md:px-6">
          <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-end 2xl:justify-between">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <BarChart3 className="h-4 w-4" />
                Товары и категории ABC
              </div>
              <div>
                <h3 className="text-xl font-semibold text-slate-900 md:text-2xl">
                  Таблица ABC-анализа
                </h3>
                <p className="mt-1 max-w-3xl text-sm text-slate-500">
                  Сравнивайте товары по выручке, марже и итоговой категории,
                  чтобы быстро видеть сильные и слабые позиции ассортимента.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={handleExport}
                disabled={
                  isLoading || !data.length || visibleColumnsCount === 0
                }
                className="h-10 rounded-2xl bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] px-4 text-xs font-semibold text-white shadow-[0_18px_34px_-26px_rgba(30,58,138,0.65)] hover:opacity-95"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Скачать Excel
              </Button>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm">
                {sourceLabel}
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm">
                {reportTypeLabel}
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm">
                {modeLabel}
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm">
                Видимых колонок: {visibleColumnsCount}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-b from-slate-50 to-white p-3 md:p-4">
          <div className="rounded-[28px] bg-white/85 p-2 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.3)]">
            <ABCTable
              items={data}
              isLoading={isLoading}
              columnVisibility={columnVisibility}
              periodLabel={periodLabel}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
