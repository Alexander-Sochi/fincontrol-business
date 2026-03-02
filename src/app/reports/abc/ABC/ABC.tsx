"use client";

import { useEffect, useState } from "react";
import ABCTable from "@/components/Tables/ABC/ABC";
import { fetchABC, fetchABCWithDate } from "@/lib/abc"; 
import { StrictFiltersABC, Abc, FiltersABC, ABCReportResult } from "@/types/types"; 

import { Card } from "@/components/ui/card";
import DateRangeFilter from "@/components/DateRange/DateRangeFilter";
import { toast } from "sonner";
import AccordionFilters from "@/components/AccordionFilters/AccordionFilters";
import Filters from "./Filters/Filters";
import { format } from "date-fns"; 

export default function ABC() {
  const [data, setData] = useState<Abc[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState<{ dateFrom: Date | null; dateTo: Date | null }>({
    dateFrom: null,
    dateTo: null,
  });
  const [filters, setFilters] = useState<FiltersABC>({
    tax: "0",
    kpiManager: "0",
    reportType: "Barcode",
  });

  const availableColumns = {
    barcode: "Баркод",
  wbArticle: "Артикул WB",
  brandName: "Бренд",
  productType: "Тип товара",
  sellersArticle: "Артикул поставщика",
  size: "Размер",

  categoryRevenue: "Категория АВС (Выручка)",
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

  categoryMargin: "Категория АВС (Маржа)",
  grossMargin: "Валовая маржа",

  categoryFinalMargin: "Категория АВС (Итоговая маржа)",
  marginPercentageAfterAdvertising: "Маржа (%) после рекламы",

  marginPercentageAdvertising: "Маржа (%) по рекламе",
  advertisingPercentage: "Процент рекламных затрат",

  accumulatedInterestAfterAd: "Накопленный % после рекламы",
  };

  const defaultVisibleColumns: Record<string, boolean> = Object.fromEntries(
    Object.keys(availableColumns).map((k) => [k, true])
  );

  const [columnVisibility, setColumnVisibility] =
    useState<Record<string, boolean>>(defaultVisibleColumns);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);

        const safeFilters: StrictFiltersABC = {
          tax: filters.tax ?? "0",
          kpiManager: filters.kpiManager ?? "0",
          isUnit: filters.isUnit ?? false,
        };


        let response: ABCReportResult;

        if (dateRange.dateFrom && dateRange.dateTo) {
          const formattedDateFrom = format(dateRange.dateFrom, "yyyy-MM-dd");
          const formattedDateTo = format(dateRange.dateTo, "yyyy-MM-dd");

          response = await fetchABCWithDate(
            filters.reportType,
            formattedDateFrom,
            formattedDateTo,
            safeFilters
          );
        } else {
          response = await fetchABC(filters.reportType, safeFilters);
        }

        setData(response?.Items ?? []);
      } catch (error) {
        toast.error("Не удалось загрузить данные");
        console.error(error);
        setData([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [dateRange, filters]);

  return (
    <>
      <AccordionFilters>
        <DateRangeFilter
          onDateRangeChange={(from, to) => setDateRange({ dateFrom: from, dateTo: to })}
        />
        <div className="mt-3">
          <Filters
            onFiltersChange={(newFilters) => setFilters(newFilters)}
            onColumnsChange={setColumnVisibility}
            availableColumns={availableColumns}
            defaultVisibleColumns={defaultVisibleColumns}
          />
        </div>
      </AccordionFilters>

      <Card className="mt-5 rounded-3xl bg-white p-4">
        <ABCTable
          items={data}
          isLoading={isLoading}
          columnVisibility={columnVisibility}
        />
      </Card>
    </>
  );
}
