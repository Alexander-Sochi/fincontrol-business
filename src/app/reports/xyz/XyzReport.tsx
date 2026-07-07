"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format, subMonths } from "date-fns";
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  PackageSearch,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldMinus,
  ShieldX,
  SlidersHorizontal,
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
import DatePicker from "@/components/DatePicker/DatePicker";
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
import { formatApiDate, formatDisplayDate, parseApiDate } from "@/lib/date";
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

const COMPARISON_LABELS: Record<XyzInterval, string> = {
  Day: "по дням",
  Week: "по неделям",
  Month: "по месяцам",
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
        header: "Группа",
        sortingFn: (a, b) => CATEGORY_ORDER[a.original.category] - CATEGORY_ORDER[b.original.category],
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label={expanded.has(rowId(row.original)) ? "Скрыть продажи по периодам" : "Показать продажи по периодам"}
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
      { accessorFn: (row) => row.key.subjectName, id: "name", header: "Товар" },
      { accessorFn: (row) => row.key.saName, id: "article", header: "Артикул" },
      { accessorFn: (row) => row.key.tsName, id: "size", header: "Размер" },
      { accessorFn: (row) => row.key.barcode, id: "barcode", header: "Штрихкод" },
      { accessorKey: "totalSales", header: "Продано", cell: ({ getValue }) => INTEGER.format(getValue<number>()) },
      { accessorKey: "totalReturns", header: "Возвращено", cell: ({ getValue }) => INTEGER.format(getValue<number>()) },
      { accessorKey: "averageSales", header: "Средние продажи", cell: ({ getValue }) => DECIMAL.format(getValue<number>()) },
      { accessorKey: "standardDeviation", header: "Разброс продаж", cell: ({ getValue }) => DECIMAL.format(getValue<number>()) },
      {
        accessorKey: "coefficientOfVariation",
        id: "coefficientOfVariation",
        header: "Изменчивость, %",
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
                  <tr><th className="px-4 py-3">Период с</th><th className="px-4 py-3">Период по</th><th className="px-4 py-3">Продано</th><th className="px-4 py-3">Возвращено</th></tr>
                </thead>
                <tbody>
                  {row.original.buckets.length ? row.original.buckets.map((bucket, index) => (
                    <tr key={`${bucket.dateFrom}-${index}`} className="border-t border-slate-100">
                      <td className="px-4 py-3">{formatBucketDate(bucket.dateFrom)}</td>
                      <td className="px-4 py-3">{formatBucketDate(bucket.dateTo)}</td>
                      <td className="px-4 py-3">{INTEGER.format(bucket.sales)}</td>
                      <td className="px-4 py-3">{INTEGER.format(bucket.returns)}</td>
                    </tr>
                  )) : <tr><td colSpan={4} className="px-4 py-5 text-center text-slate-500">Для этого товара пока нет подробных данных</td></tr>}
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
      setError(loadError instanceof Error ? loadError.message : "Не удалось получить данные о продажах.");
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

  const visiblePeriod = `${
    parseApiDate(filters.dateFrom)
      ? formatDisplayDate(parseApiDate(filters.dateFrom)!)
      : filters.dateFrom
  } — ${
    parseApiDate(filters.dateTo)
      ? formatDisplayDate(parseApiDate(filters.dateTo)!)
      : filters.dateTo
  }`;

  return (
    <div className="space-y-6" data-testid={`xyz-state-${state}`}>
      <ReportHero
        eyebrow="Управление ассортиментом · XYZ"
        title="Какие товары продаются стабильно"
        description="Отчёт разделит товары по устойчивости спроса. Вы увидите, что можно закупать увереннее, а где запас лучше планировать осторожно."
        pills={<><ReportPill icon={<CalendarRange className="h-4 w-4" />} label={`Период: ${visiblePeriod}`} /><ReportPill icon={<BarChart3 className="h-4 w-4" />} label={`Сравнение ${COMPARISON_LABELS[filters.interval]}`} accent="blue" /></>}
      />

      <ReportMetricsGrid>
        <ReportMetricCard label="Стабильные товары · X" value={INTEGER.format(totals.X)} description="Спрос легко планировать" icon={<ShieldCheck className="h-5 w-5" />} tone="emerald" />
        <ReportMetricCard label="Спрос меняется · Y" value={INTEGER.format(totals.Y)} description="Запас требует внимания" icon={<ShieldMinus className="h-5 w-5" />} tone="amber" />
        <ReportMetricCard label="Нерегулярные продажи · Z" value={INTEGER.format(totals.Z)} description="Лучше избегать излишков" icon={<ShieldX className="h-5 w-5" />} tone="rose" />
        <ReportMetricCard label="Товаров в отчёте" value={INTEGER.format(totalProducts)} description="Весь выбранный ассортимент" icon={<PackageSearch className="h-5 w-5" />} tone="blue" />
      </ReportMetricsGrid>

      <Card className="overflow-hidden rounded-[28px] border-slate-200/80 bg-white/90 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.35)]">
        <div className="border-b border-slate-200/70 bg-[linear-gradient(135deg,rgba(239,246,255,0.9),rgba(248,250,252,0.9))] px-4 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700"><SlidersHorizontal className="h-5 w-5" /></div>
            <div><h2 className="text-base font-semibold text-slate-900 sm:text-lg">Настройте отчёт</h2><p className="mt-1 text-sm text-slate-500">Выберите период и как подробно сравнивать продажи. Результат появится после нажатия кнопки.</p></div>
          </div>
        </div>
        <div className="p-4 sm:p-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_1.6fr_auto] xl:items-end">
            <div className="space-y-2"><Label htmlFor="xyz-date-from">Начало периода</Label><DatePicker id="xyz-date-from" aria-label="Начало периода" field={{ value: parseApiDate(filters.dateFrom), onChange: (date) => update("dateFrom", date ? formatApiDate(date) : "") }} buttonClassName="w-full sm:w-full" /></div>
            <div className="space-y-2"><Label htmlFor="xyz-date-to">Конец периода</Label><DatePicker id="xyz-date-to" aria-label="Конец периода" field={{ value: parseApiDate(filters.dateTo), onChange: (date) => update("dateTo", date ? formatApiDate(date) : "") }} buttonClassName="w-full sm:w-full" /></div>
            <div className="space-y-2"><Label>Сравнивать продажи</Label><Select value={filters.interval} onValueChange={(value: XyzInterval) => update("interval", value)}><SelectTrigger aria-label="Сравнивать продажи"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Day">По дням</SelectItem><SelectItem value="Week">По неделям</SelectItem><SelectItem value="Month">По месяцам</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>Показать товары</Label><Select value={filters.category} onValueChange={(value: XyzCategoryFilter) => update("category", value)}><SelectTrigger aria-label="Показать товары"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All">Все товары</SelectItem><SelectItem value="X">Стабильные · X</SelectItem><SelectItem value="Y">Спрос меняется · Y</SelectItem><SelectItem value="Z">Нерегулярные · Z</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label htmlFor="xyz-search">Найти товар</Label><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><Input id="xyz-search" aria-label="Найти товар" className="pl-9" placeholder="Название, артикул или штрихкод" value={filters.search} onChange={(event) => update("search", event.target.value)} /></div></div>
            <Button className="h-10 rounded-xl bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] px-5 text-white shadow-[0_16px_32px_-20px_rgba(30,58,138,0.8)] hover:opacity-95" disabled={state === "loading"} onClick={() => void load({ dateFrom: filters.dateFrom, dateTo: filters.dateTo, interval: filters.interval })}>
              {state === "loading" ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <BarChart3 className="mr-2 h-4 w-4" />}Показать результат
            </Button>
          </div>
          {validationError ? <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{validationError}</p> : null}
        </div>
      </Card>

      <Card className="overflow-hidden rounded-[28px] border-slate-200 bg-white/90 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.3)]">
        <div className="border-b border-slate-200/70 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><div className="flex items-center gap-2 text-blue-700"><Activity className="h-4 w-4" /><span className="text-xs font-semibold uppercase tracking-[0.14em]">Результат</span></div><h2 className="mt-2 text-lg font-semibold text-slate-900 sm:text-xl">Товары и стабильность спроса</h2><p className="mt-1 text-sm text-slate-500">Нажмите на стрелку у товара, чтобы посмотреть продажи по отдельным периодам.</p></div>
            {state === "success" ? <span className="inline-flex w-fit rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">Найдено товаров: {INTEGER.format(visibleRows.length)}</span> : null}
          </div>
        </div>
        <div className="p-3 sm:p-4">
          {state === "idle" ? <EmptyState title="Всё готово к анализу" description="Выберите период выше и нажмите «Показать результат». Мы разделим товары по стабильности спроса." icon={<CircleHelp className="h-5 w-5" />} /> : null}
          {state === "loading" ? <div className="flex min-h-[320px] items-center justify-center"><Loader variant="report" label="Сравниваем продажи товаров" badge="Подготавливаем результат" title="Анализируем спрос за выбранный период" description="Смотрим, насколько ровно продавался каждый товар, и распределяем ассортимент по трём понятным группам." pipeline="Оценка спроса" steps={["Продажи", "Стабильность", "Результат"]} /></div> : null}
          {state === "error" ? <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/60 p-6 text-center"><AlertTriangle className="h-9 w-9 text-rose-600" /><h2 className="mt-3 text-lg font-semibold text-slate-900">Не удалось получить данные</h2><p role="alert" className="mt-2 max-w-2xl whitespace-pre-wrap break-words text-sm text-slate-700">{error}</p><Button variant="outline" className="mt-5 rounded-xl border-rose-200 bg-white" onClick={() => lastRequest.current && void load(lastRequest.current)}><RefreshCw className="mr-2 h-4 w-4" />Попробовать снова</Button></div> : null}
          {state === "success" && !visibleRows.length ? <EmptyState title="Товары не найдены" description="Измените период, группу или поисковый запрос — возможно, нужные товары появятся в результате." /> : null}
          {state === "success" && visibleRows.length ? <XyzTable rows={visibleRows} /> : null}
        </div>
      </Card>
    </div>
  );
}
