"use client";
import EmptyState from "@/components/EmptyState/EmptyState";
import {
  ColumnDef,
  CellContext,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
  Row,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useState, useEffect, useMemo } from "react";
import Loader from "@/components/LoaderForTables/Loader";
import { formatCurrency } from "@/lib/utils";
import { Abc } from "@/types/types";
import clsx from "clsx";

// ------------------- КОНСТАНТЫ И ТИПЫ -------------------

/* Массив рейтингов в порядке убывания приоритета (AAA -> CCC) */
const ABC_RATING = [
  "AAA", "AAB", "AAC",
  "ABA", "ACA", "ABB",
  "ABC", "ACB", "ACC",
  "BAA", "BAB", "BAC",
  "BBA", "BBB", "BBC",
  "BCA", "BCB", "BCC",
  "CAA", "CAB", "CAC",
  "CBA", "CBB", "CBC",
  "CCA", "CCB", "CCC",
] as const;

/* Названия колонок */
const columnNames: Record<keyof Abc | "combinedABC", string> = {
  combinedABC: "ABC рейтинг",
  barcode: "Баркод",
  wbArticle: "Артикул WB",
  brandName: "Бренд",
  productType: "Тип товара",
  sellersArticle: "Артикул поставщика",
  size: "Размер",
  categoryRevenue: "Категория АВС (Выручка)",
  categoryMargin: "Категория АВС (Маржа)",
  categoryFinalMargin: "Категория АВС (Итоговая маржа)",
  successfulSales: "Кол-во успешных продаж",
  averageRetailPrice: "Средняя розничная цена",
  retailPriceSum: "Выручка (розничная цена)",
  percentageTotalRevenue: "Доля товара в общей выручке",
  commissionWb: "Комиссия WB",
  commissionWbPercent: "Комиссия WB (%)",
  acquiringFee: "Эквайринг",
  percentageBankCommissionAmount: "Комиссия банка",
  acquiringShareRevenue: "Доля эквайринга в выручке",
  logistics: "Логистика",
  logisticsShareRevenue: "Доля логистики в выручке",
  paidStorage: "Платное хранение",
  paidStorageShareRevenue: "Доля платного хранения",
  paidAcceptances: "Платная приёмка",
  paidAcceptancesShareRevenue: "Доля платной приёмки",
  costPrice: "Себестоимость",
  costPriceShareRevenue: "Доля себестоимости",
  directCosts: "Прямые затраты",
  marginBeforeAdvertising: "Маржа до рекламы",
  marginality: "Маржинальность",
  marginPercentage: "Процент общей маржи",
  externalAdvertising: "Внешняя реклама",
  internalAdvertising: "Внутренняя реклама",
  drrRetail: "DDR (розничная)",
  drrClient: "DDR (клиентская)",
  chargeReview: "Списание за отзыв",
  marginAfterAdvertising: "Маржа после рекламы",
  marginalityAfterAdvertising: "Маржинальность после рекламы",
  nds: "НДС",
  tax: "Налог",
  marginAfterTaxes: "Маржа после налогов",
  marginalityAfterTaxes: "Маржинальность после налогов",
  kpiManager: "KPI менеджеру",
  finalMarginNds: "Маржа итоговая с НДС",
  marginalityFinalNds: "Маржинальность итоговая с НДС",
  finalMarginWithoutNds: "Маржа итоговая без НДС",
  marginalityFinaWithoutlNds: "Маржинальность без НДС",
  finalMargin: "Маржа итоговая",
  marginalityFinalMargin: "Маржинальность итоговая",
  numberSalesWithReturns: "Продажи с возвратами",
  revenueSales: "Выручка продажи (опт)",
  shareRetailAmount: "Доля в розничной выручке",
  shareSalesSuccessfulSales: "Доля в успешных продажах",
  markupTopCheck: "Наценка от верхнего чека",
  retailAmount: "Розничная сумма",
  grossMargin: "Валовая маржа",
  marginPercentageAfterAdvertising: "Маржа (%) после рекламы",
  marginPercentageAdvertising: "Маржа (%) по рекламе",
  advertisingPercentage: "Процент рекламных затрат",
  accumulatedInterestAfterAd: "Накопленный % после рекламы",
};

interface DataTableProps {
  items: Abc[];
  isLoading?: boolean;
  columnVisibility: VisibilityState;
}

// Расширяем тип, чтобы он включал combinedABC
type AbcWithCombined = Abc & { combinedABC: string };

// ------------------- ЛОГИКА СОРТИРОВКИ -------------------

/**
 * Функция сравнения для TanStack Table.
 * Возвращает индекс из массива ABC_RATING.
 * AAA (индекс 0) будет сверху при asc сортировке.
 */
const abcSortingFn = (
  rowA: Row<AbcWithCombined>,
  rowB: Row<AbcWithCombined>,
  columnId: string
): number => {
  const valA = (rowA.getValue(columnId) as string)?.toUpperCase() || "";
  const valB = (rowB.getValue(columnId) as string)?.toUpperCase() || "";

  // Приводим readonly массив к типу string[], чтобы indexOf принял произвольную строку
  // Это безопасно, так как мы просто ищем индекс
  let indexA = (ABC_RATING as readonly string[]).indexOf(valA);
  let indexB = (ABC_RATING as readonly string[]).indexOf(valB);

  if (indexA === -1) indexA = 999;
  if (indexB === -1) indexB = 999;

  return indexA - indexB;
};

// ------------------- КОМПОНЕНТ -------------------

export default function ABCTable({
  items,
  isLoading = false,
  columnVisibility,
}: DataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => setIsHydrated(true), []);
const data: AbcWithCombined[] = useMemo(
    () =>
      items.map((r) => ({
        ...r,
        combinedABC: `${r.categoryRevenue ?? ""}${r.categoryMargin ?? ""}${r.categoryFinalMargin ?? ""}`,
      })),
    [items]
  );
  /* 1. Подготовка данных: добавляем combinedABC */
  const itemsWithABC: AbcWithCombined[] = useMemo(() => {
    return items.map((row) => ({
      ...row,
      combinedABC: `${row.categoryRevenue ?? ""}${row.categoryMargin ?? ""}${row.categoryFinalMargin ?? ""}`,
    }));
  }, [items]);

  /* 2. Форматирование значений в ячейках */
  const formatValue = (
    key: string,
    v: string | number | null | undefined
  ) => {
    if (v == null || v === "") return "-";
    const numberWithoutCurrency = ["successfulSales", "numberSalesWithReturns"];
    if (numberWithoutCurrency.includes(key)) {
      return typeof v === "number" ? v : v ?? "-";
    }
    if (key.toLowerCase().includes("share")) return v + " %";
    if (key.toLowerCase().includes("percent")) return v + " %";
    if (typeof v === "number") return formatCurrency(v);
    return v;
  };

  /* 3. Определение колонок */
  const columns = useMemo<ColumnDef<AbcWithCombined>[]>(() => {
    const allKeys = Object.keys(columnNames) as (keyof typeof columnNames)[];

    return allKeys.map((key) => ({
      accessorKey: key,
      header: columnNames[key],
      sortingFn: key === "combinedABC" ? abcSortingFn : "alphanumeric",
      cell: (ctx: CellContext<AbcWithCombined, unknown>) => {
        const value = ctx.getValue();
        return (
          <div className="whitespace-nowrap text-left">
            {formatValue(key, value as string | number | null | undefined)}
          </div>
        );
},

    }));
  }, []);

  const table = useReactTable({
    data: itemsWithABC,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (!isHydrated) return null;



 if (isLoading) {
    return (
      <div className="h-[260px] flex items-center justify-center rounded-2xl border bg-white shadow-lg">
        <Loader />
      </div>
    );
  }


if (!data.length) {
  return (
    <EmptyState
      title="За выбранный период нет данных"
      description="Попробуйте изменить даты, фильтры или проверить корректность выбранных параметров"
    />
  );
}



  /* -------- TABLE -------- */

  return (
    <div className="rounded-2xl border shadow-lg bg-white">
      <div className="overflow-x-auto">
        <Table className="min-w-max text-sm">
          <TableHeader className="sticky top-0 z-20 bg-gray-100">
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((h) => {
                  const sorted = h.column.getIsSorted();
                  return (
                    <TableHead
                      key={h.id}
                      onClick={h.column.getToggleSortingHandler()}
                      className="px-4 py-3 cursor-pointer select-none whitespace-nowrap"
                    >
                      <div className="flex justify-between items-center">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <div className="ml-2 text-xs">
                          <div className={clsx(sorted === "asc" ? "text-blue-500" : "text-gray-300")}>▲</div>
                          <div className={clsx(sorted === "desc" ? "text-blue-500" : "text-gray-300")}>▼</div>
                        </div>
                      </div>
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} className="hover:bg-blue-50">
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="px-4 py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}