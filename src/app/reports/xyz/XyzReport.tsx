"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format, subMonths } from "date-fns";
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  PackageSearch,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldMinus,
  ShieldX,
} from "lucide-react";
import {
  type ColumnDef,
  type Row,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";

import EmptyState from "@/components/EmptyState/EmptyState";
import Loader from "@/components/LoaderForTables/Loader";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  fetchXyzReport,
  filterXyzRows,
  formatXyzCv,
  validateXyzPeriod,
} from "@/lib/xyz";
import type {
  XyzCategory,
  XyzCategoryFilter,
  XyzInterval,
  XyzReportParams,
  XyzReportResponse,
  XyzRow,
} from "@/types/xyz";

const INTERVAL_LABELS: Record<XyzInterval, string> = {
  Day: "День",
  Week: "Неделя",
  Month: "Месяц",
};
const CATEGORY_ORDER: Record<XyzCategory, number> = { X: 0, Y: 1, Z: 2 };
const INTEGER = new Intl.NumberFormat("ru-RU");
const DECIMAL = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const DATE = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

type ViewState = "idle" | "loading" | "success" | "error";
type Filters = XyzReportParams & { category: XyzCategoryFilter; search: string };

const isInterval = (value: string | null): value is XyzInterval =>
  value === "Day" || value === "Week" || value === "Month";
const isCategory = (value: string | null): value is XyzCategoryFilter =>
  value === "All" || value === "X" || value === "Y" || value === "Z";

function formatBucketDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value || "—" : DATE.format(date);
}

function CategoryBadge({ category }: { category: XyzCategory }) {
  const tone = {
    X: { className: "border-emerald-200 bg-emerald-50 text-emerald-700", Icon: ShieldCheck },
    Y: { className: "border-amber-200 bg-amber-50 text-amber-700", Icon: ShieldMinus },
    Z: { className: "border-rose-200 bg-rose-50 text-rose-700", Icon: ShieldX },
  }[category];

  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold", tone.className)}>
      <tone.Icon className="h-4 w-4" aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}

function XyzTable({ rows }: { rows: XyzRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "category", desc: false }]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const rowId = (row: XyzRow) => `${row.key.barcode}-${row.key.saName}-${row.key.tsName}`;

  const columns = useMemo<ColumnDef<XyzRow>[]>(
    () => [
      {
        id: "category",
        accessorKey: "category",
        header: "Категория",
        sortingFn: (a, b) => CATEGORY_ORDER[a.original.category] - CATEGORY_ORDER[b.original.category],
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label={expanded.has(rowId(row.original)) ? "Скрыть интервалы" : "Показать интервалы"}
              aria-expanded={expanded.has(rowId(row.original))}
              onClick={() => {
                const id = rowId(row.original);
                setExpanded((current) => {
                  const next = new Set(current);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                });
              }}
            >
              {expanded.has(rowId(row.original)) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
            <CategoryBadge category={row.original.category} />
          </div>
        ),
      },
      { accessorFn: (row) => row.key.subjectName, id: "name", header: "Название" },
      { accessorFn: (row) => row.key.saName, id: "article", header: "Артикул" },
      { accessorFn: (row) => row.key.tsName, id: "size", header: "Размер" },
      { accessorFn: (row) => row.key.barcode, id: "barcode", header: "Штрихкод" },
      { accessorKey: "totalSales", header: "Продажи", cell: ({ getValue }) => INTEGER.format(getValue<number>()) },
      { accessorKey: "totalReturns", header: "Возвраты", cell: ({ getValue }) => INTEGER.format(getValue<number>()) },
      { accessorKey: "averageSales", header: "Средние продажи", cell: ({ getValue }) => DECIMAL.format(getValue<number>()) },
      { accessorKey: "standardDeviation", header: "Стандартное отклонение", cell: ({ getValue }) => DECIMAL.format(getValue<number>()) },
      {
        accessorKey: "coefficientOfVariation",
        id: "coefficientOfVariation",
        header: "Коэффициент вариации",
        sortingFn: (a, b) => (a.original.coefficientOfVariation ?? Number.POSITIVE_INFINITY) - (b.original.coefficientOfVariation ?? Number.POSITIVE_INFINITY),
        cell: ({ row }) => formatXyzCv(row.original.coefficientOfVariation),
      },
    ],
    [expanded],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white">
      <Table className="table-natural-width min-w-max">
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="bg-slate-50/90">
              {group.headers.map((header) => (
                <TableHead key={header.id} className="h-14 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  <button type="button" onClick={header.column.getToggleSortingHandler()} className="flex items-center gap-2 text-left hover:text-slate-900">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getCanSort() ? <ArrowUpDown className="h-4 w-4" /> : null}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => {
            const isExpanded = expanded.has(rowId(row.original));
            return (
              <FragmentRow key={row.id} row={row} isExpanded={isExpanded} />
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

function FragmentRow({ row, isExpanded }: { row: Row<XyzRow>; isExpanded: boolean }) {
  return (
    <>
      <TableRow className="hover:bg-slate-50/80">
        {row.getVisibleCells().map((cell) => (
          <TableCell key={cell.id} className="whitespace-nowrap border-b border-slate-100 px-4 py-4 text-slate-700">
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </TableCell>
        ))}
      </TableRow>
      {isExpanded ? (
        <TableRow className="bg-slate-50/70 hover:bg-slate-50/70">
          <TableCell colSpan={row.getVisibleCells().length} className="p-3 sm:p-5">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="bg-slate-100 text-left text-xs uppercase text-slate-500">
                  <tr><th className="px-4 py-3">Начало</th><th className="px-4 py-3">Конец</th><th className="px-4 py-3">Продажи</th><th className="px-4 py-3">Возвраты</th></tr>
                </thead>
                <tbody>
                  {row.original.buckets.length ? row.original.buckets.map((bucket, index) => (
                    <tr key={`${bucket.dateFrom}-${index}`} className="border-t border-slate-100">
                      <td className="px-4 py-3">{formatBucketDate(bucket.dateFrom)}</td>
                      <td className="px-4 py-3">{formatBucketDate(bucket.dateTo)}</td>
                      <td className="px-4 py-3">{INTEGER.format(bucket.sales)}</td>
                      <td className="px-4 py-3">{INTEGER.format(bucket.returns)}</td>
                    </tr>
                  )) : <tr><td colSpan={4} className="px-4 py-5 text-center text-slate-500">Нет данных по интервалам</td></tr>}
                </tbody>
              </table>
            </div>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}

export default function XyzReport() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const today = format(new Date(), "yyyy-MM-dd");
  const defaultFrom = format(subMonths(new Date(), 3), "yyyy-MM-dd");
  const [filters, setFilters] = useState<Filters>(() => ({
    dateFrom: searchParams.get("dateFrom") ?? defaultFrom,
    dateTo: searchParams.get("dateTo") ?? today,
    interval: isInterval(searchParams.get("interval")) ? searchParams.get("interval") : "Week",
    category: isCategory(searchParams.get("category")) ? searchParams.get("category") : "All",
    search: searchParams.get("search") ?? "",
  } as Filters));
  const [state, setState] = useState<ViewState>("idle");
  const [report, setReport] = useState<XyzReportResponse | null>(null);
  const [error, setError] = useState("");
  const [validationError, setValidationError] = useState("");
  const lastRequest = useRef<XyzReportParams | null>(null);
  const abortController = useRef<AbortController | null>(null);

  useEffect(() => () => abortController.current?.abort(), []);

  useEffect(() => {
    const query = new URLSearchParams({
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      interval: filters.interval,
      category: filters.category,
    });
    if (filters.search.trim()) query.set("search", filters.search);
    router.replace(`/reports/xyz?${query.toString()}`, { scroll: false });
  }, [filters, router]);

  const load = useCallback(async (params: XyzReportParams) => {
    const periodError = validateXyzPeriod(params.dateFrom, params.dateTo, params.interval);
    setValidationError(periodError ?? "");
    if (periodError) return;

    abortController.current?.abort();
    const controller = new AbortController();
    abortController.current = controller;
    lastRequest.current = params;
    setState("loading");
    setError("");

    try {
      const result = await fetchXyzReport(params, controller.signal);
      if (controller.signal.aborted) return;
      setReport(result);
      setState("success");
    } catch (loadError) {
      if (controller.signal.aborted) return;
      setError(loadError instanceof Error ? loadError.message : "Не удалось сформировать XYZ-отчёт.");
      setState("error");
    }
  }, []);

  const visibleRows = useMemo(
    () => filterXyzRows(report?.rows ?? [], filters.category, filters.search),
    [filters.category, filters.search, report?.rows],
  );
  const totals = report?.totals ?? { X: 0, Y: 0, Z: 0 };
  const totalProducts = totals.X + totals.Y + totals.Z;

  const update = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  return (
    <div className="space-y-6" data-testid={`xyz-state-${state}`}>
      <ReportHero
        eyebrow="XYZ-отчёт"
        title="XYZ-анализ стабильности продаж"
        description="Оцените предсказуемость спроса по товарам, сравните вариативность продаж и раскройте динамику по временным интервалам."
        pills={<><ReportPill icon={<CalendarRange className="h-4 w-4" />} label={`${filters.dateFrom} — ${filters.dateTo}`} /><ReportPill icon={<BarChart3 className="h-4 w-4" />} label={`Интервал: ${INTERVAL_LABELS[filters.interval]}`} accent="blue" /></>}
      />

      <ReportMetricsGrid>
        <ReportMetricCard label="Категория X" value={INTEGER.format(totals.X)} description="Стабильный спрос" icon={<ShieldCheck className="h-5 w-5" />} tone="emerald" />
        <ReportMetricCard label="Категория Y" value={INTEGER.format(totals.Y)} description="Умеренная вариативность" icon={<ShieldMinus className="h-5 w-5" />} tone="amber" />
        <ReportMetricCard label="Категория Z" value={INTEGER.format(totals.Z)} description="Нерегулярный спрос" icon={<ShieldX className="h-5 w-5" />} tone="rose" />
        <ReportMetricCard label="Всего товаров" value={INTEGER.format(totalProducts)} description="В сформированном отчёте" icon={<PackageSearch className="h-5 w-5" />} tone="blue" />
      </ReportMetricsGrid>

      <Card className="rounded-[28px] border-slate-200 bg-white/90 p-4 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.35)] sm:p-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_0.8fr_0.8fr_1.6fr_auto] xl:items-end">
          <div className="space-y-2"><Label htmlFor="xyz-date-from">Дата начала</Label><Input id="xyz-date-from" aria-label="Дата начала" type="date" value={filters.dateFrom} onChange={(event) => update("dateFrom", event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="xyz-date-to">Дата окончания</Label><Input id="xyz-date-to" aria-label="Дата окончания" type="date" value={filters.dateTo} onChange={(event) => update("dateTo", event.target.value)} /></div>
          <div className="space-y-2"><Label>Интервал</Label><Select value={filters.interval} onValueChange={(value: XyzInterval) => update("interval", value)}><SelectTrigger aria-label="Интервал"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Day">День</SelectItem><SelectItem value="Week">Неделя</SelectItem><SelectItem value="Month">Месяц</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label>Категория</Label><Select value={filters.category} onValueChange={(value: XyzCategoryFilter) => update("category", value)}><SelectTrigger aria-label="Категория"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All">Все</SelectItem><SelectItem value="X">X</SelectItem><SelectItem value="Y">Y</SelectItem><SelectItem value="Z">Z</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="xyz-search">Поиск</Label><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><Input id="xyz-search" aria-label="Поиск" className="pl-9" placeholder="Штрихкод, артикул или название" value={filters.search} onChange={(event) => update("search", event.target.value)} /></div></div>
          <Button className="h-10 rounded-xl bg-slate-900 px-5 text-white hover:bg-slate-800" disabled={state === "loading"} onClick={() => void load({ dateFrom: filters.dateFrom, dateTo: filters.dateTo, interval: filters.interval })}>
            {state === "loading" ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <BarChart3 className="mr-2 h-4 w-4" />}Сформировать
          </Button>
        </div>
        {validationError ? <p role="alert" className="mt-3 text-sm font-medium text-rose-600">{validationError}</p> : null}
      </Card>

      <Card className="overflow-hidden rounded-[28px] border-slate-200 bg-white/90 p-3 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.3)] sm:p-4">
        {state === "idle" ? <EmptyState title="Отчёт ещё не сформирован" description="Настройте период и нажмите «Сформировать». Запрос отправится только после нажатия кнопки." icon={<BarChart3 className="h-5 w-5" />} /> : null}
        {state === "loading" ? <div className="flex min-h-[320px] items-center justify-center"><Loader variant="report" label="Формируем XYZ-отчёт" badge="XYZ-анализ" title="Рассчитываем стабильность продаж" description="Собираем продажи по интервалам и вычисляем коэффициент вариации." pipeline="XYZ-анализ" steps={["Продажи", "Отклонение", "Категории"]} /></div> : null}
        {state === "error" ? <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/60 p-6 text-center"><AlertTriangle className="h-9 w-9 text-rose-600" /><h2 className="mt-3 text-lg font-semibold text-slate-900">Не удалось сформировать отчёт</h2><p role="alert" className="mt-2 max-w-2xl whitespace-pre-wrap break-words text-sm text-slate-700">{error}</p><Button variant="outline" className="mt-5 rounded-xl border-rose-200 bg-white" onClick={() => lastRequest.current && void load(lastRequest.current)}><RefreshCw className="mr-2 h-4 w-4" />Повторить загрузку</Button></div> : null}
        {state === "success" && !visibleRows.length ? <EmptyState title="За выбранный период нет данных" description="Попробуйте изменить период, категорию или поисковый запрос и сформировать отчёт снова." /> : null}
        {state === "success" && visibleRows.length ? <XyzTable rows={visibleRows} /> : null}
      </Card>
    </div>
  );
}
