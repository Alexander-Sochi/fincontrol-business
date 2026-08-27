"use client";

import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  ShieldMinus,
  ShieldX,
} from "lucide-react";
import {
  type CellContext,
  type ColumnDef,
  type Row,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import EmptyState from "@/components/EmptyState/EmptyState";
import Loader from "@/components/LoaderForTables/Loader";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ABC_COLUMN_LABELS } from "@/lib/abcReportConfig";
import { cn, formatCurrency } from "@/lib/utils";
import type { Abc } from "@/types/types";

const ABC_RATING = [
  "AAA",
  "AAB",
  "AAC",
  "ABA",
  "ACA",
  "ABB",
  "ABC",
  "ACB",
  "ACC",
  "BAA",
  "BAB",
  "BAC",
  "BBA",
  "BBB",
  "BBC",
  "BCA",
  "BCB",
  "BCC",
  "CAA",
  "CAB",
  "CAC",
  "CBA",
  "CBB",
  "CBC",
  "CCA",
  "CCB",
  "CCC",
] as const;

const TEXT_COLUMNS = new Set([
  "combinedABC",
  "barcode",
  "wbArticle",
  "brandName",
  "productType",
  "sellersArticle",
  "size",
  "categoryRevenue",
  "categoryMargin",
  "categoryFinalMargin",
]);

const COUNT_COLUMNS = new Set(["successfulSales", "numberSalesWithReturns"]);

const PERCENT_COLUMNS = new Set([
  "percentageTotalRevenue",
  "commissionWbPercent",
  "percentageBankCommissionAmount",
  "acquiringShareRevenue",
  "logisticsShareRevenue",
  "paidStorageShareRevenue",
  "paidAcceptancesShareRevenue",
  "costPriceShareRevenue",
  "marginality",
  "marginPercentage",
  "drrRetail",
  "drrClient",
  "marginalityAfterAdvertising",
  "marginalityAfterTaxes",
  "marginalityFinalNds",
  "marginalityFinaWithoutlNds",
  "marginalityFinalMargin",
  "shareRetailAmount",
  "shareSalesSuccessfulSales",
  "markupTopCheck",
  "marginPercentageAfterAdvertising",
  "marginPercentageAdvertising",
  "advertisingPercentage",
  "accumulatedInterestAfterAd",
]);

const INTEGER_FORMATTER = new Intl.NumberFormat("ru-RU");
const DECIMAL_FORMATTER = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

type AbcWithCombined = Abc & { combinedABC: string };

interface DataTableProps {
  items: Abc[];
  isLoading?: boolean;
  columnVisibility: VisibilityState;
  periodLabel?: string;
}

const abcSortingFn = (
  rowA: Row<AbcWithCombined>,
  rowB: Row<AbcWithCombined>,
  columnId: string,
): number => {
  const valueA = String(rowA.getValue(columnId) ?? "").toUpperCase();
  const valueB = String(rowB.getValue(columnId) ?? "").toUpperCase();

  let indexA = (ABC_RATING as readonly string[]).indexOf(valueA);
  let indexB = (ABC_RATING as readonly string[]).indexOf(valueB);

  if (indexA === -1) indexA = Number.MAX_SAFE_INTEGER;
  if (indexB === -1) indexB = Number.MAX_SAFE_INTEGER;

  return indexA - indexB;
};

const formatValue = (
  key: string,
  value: string | number | null | undefined,
): string => {
  if (value == null || value === "") {
    return "—";
  }

  if (COUNT_COLUMNS.has(key)) {
    return INTEGER_FORMATTER.format(Number(value));
  }

  if (PERCENT_COLUMNS.has(key)) {
    return `${DECIMAL_FORMATTER.format(Number(value))} %`;
  }

  if (TEXT_COLUMNS.has(key)) {
    return String(value);
  }

  if (typeof value === "number") {
    return formatCurrency(value);
  }

  return String(value);
};

const getRatingTone = (rating: string) => {
  const firstLetter = rating[0]?.toUpperCase();

  if (firstLetter === "A") {
    return {
      wrap: "border-emerald-200 bg-emerald-50 text-emerald-700",
      icon: <ShieldCheck className="h-4 w-4" />,
    };
  }

  if (firstLetter === "B") {
    return {
      wrap: "border-amber-200 bg-amber-50 text-amber-700",
      icon: <ShieldMinus className="h-4 w-4" />,
    };
  }

  return {
    wrap: "border-rose-200 bg-rose-50 text-rose-700",
    icon: <ShieldX className="h-4 w-4" />,
  };
};

export default function ABCTable({
  items,
  isLoading = false,
  columnVisibility,
  periodLabel,
}: DataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "combinedABC", desc: false },
  ]);

  const data = useMemo<AbcWithCombined[]>(
    () =>
      items.map((item) => ({
        ...item,
        combinedABC: `${item.categoryRevenue ?? ""}${item.categoryMargin ?? ""}${item.categoryFinalMargin ?? ""}`,
      })),
    [items],
  );

  const columns = useMemo<ColumnDef<AbcWithCombined>[]>(() => {
    const allKeys = Object.keys(ABC_COLUMN_LABELS);

    return allKeys.map((key) => ({
      accessorKey: key,
      header: ABC_COLUMN_LABELS[key],
      sortingFn: key === "combinedABC" ? abcSortingFn : "alphanumeric",
      cell: ({ getValue }: CellContext<AbcWithCombined, unknown>) => {
        const value = getValue() as string | number | null | undefined;

        if (key === "combinedABC") {
          const rating = String(value ?? "—");
          const tone = getRatingTone(rating);

          return (
            <div
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold",
                tone.wrap,
              )}
            >
              {tone.icon}
              <span>{rating}</span>
            </div>
          );
        }

        return (
          <div
            className={cn(
              "min-w-[120px] whitespace-nowrap text-sm text-slate-700",
              key === "barcode" ||
                key === "wbArticle" ||
                key === "sellersArticle"
                ? "font-medium text-slate-900"
                : "",
            )}
            title={formatValue(key, value)}
          >
            {formatValue(key, value)}
          </div>
        );
      },
    }));
  }, []);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const visibleColumnsKey = useMemo(
    () =>
      Object.entries(columnVisibility)
        .filter(([, isVisible]) => isVisible !== false)
        .map(([key]) => key)
        .join("|"),
    [columnVisibility],
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-[24px] border border-slate-200 bg-white">
        <Loader
          variant="report"
          label="Загружаем ABC-отчет"
          badge="Сборка ABC"
          title="ABC-отчет собирается дольше обычного"
          description="Считаем выручку, маржу, продажи и итоговые категории товаров. Таблица появится автоматически, как только ассортиментный срез будет готов."
          pipeline="ABC-анализ ассортимента"
          steps={["Продажи", "Маржа", "Категории"]}
        />
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="rounded-[24px] border border-slate-200 bg-white p-3">
        <EmptyState
          title={
            periodLabel
              ? `За период ${periodLabel} нет данных`
              : "За выбранный период нет данных"
          }
          description="Запрос выполнен успешно. Попробуйте изменить даты или параметры отчета, чтобы построить новый срез ABC-анализа."
        />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_18px_40px_-34px_rgba(15,23,42,0.22)]">
      <div className="overflow-x-auto">
        <Table
          key={visibleColumnsKey}
          scrollHint="Листайте ABC по показателям"
          className="table-natural-width min-w-max text-sm"
        >
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="border-slate-200 bg-slate-50/90"
              >
                {headerGroup.headers.map((header, index) => {
                  const sorted = header.column.getIsSorted();
                  const isFirstColumn = index === 0;

                  return (
                    <TableHead
                      key={header.id}
                      className={cn(
                        "h-14 border-b border-slate-200 px-4 py-3 align-middle text-xs font-semibold uppercase tracking-[0.16em] text-slate-500",
                        isFirstColumn &&
                          "sticky left-0 z-20 bg-slate-50/95 shadow-[inset_-1px_0_0_rgba(226,232,240,1)]",
                      )}
                    >
                      {header.isPlaceholder ? null : (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="flex items-center gap-2 text-left transition-colors hover:text-slate-900"
                        >
                          <span>
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                          </span>
                          {sorted === "asc" ? (
                            <ChevronUp className="h-4 w-4 text-blue-600" />
                          ) : sorted === "desc" ? (
                            <ChevronDown className="h-4 w-4 text-blue-600" />
                          ) : (
                            <ArrowUpDown className="h-4 w-4 text-slate-400" />
                          )}
                        </button>
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className="group border-slate-100 transition-colors hover:bg-slate-50/80"
              >
                {row.getVisibleCells().map((cell, index) => {
                  const isFirstColumn = index === 0;

                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "border-b border-slate-100 px-4 py-4 align-top",
                        isFirstColumn &&
                          "sticky left-0 z-10 bg-white shadow-[inset_-1px_0_0_rgba(241,245,249,1)] group-hover:bg-slate-50/80",
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
