import type { ABCReportType } from "@/types/types";

export const ABC_REPORT_TYPE_LABELS: Record<ABCReportType, string> = {
  Article: "По артикулу",
  Barcode: "По баркоду",
  ProductType: "По категории",
};

export const ABC_REPORT_TYPE_OPTIONS: Array<{
  value: ABCReportType;
  label: string;
}> = [
  { value: "Barcode", label: ABC_REPORT_TYPE_LABELS.Barcode },
  { value: "Article", label: ABC_REPORT_TYPE_LABELS.Article },
  { value: "ProductType", label: ABC_REPORT_TYPE_LABELS.ProductType },
];

export const ABC_COLUMN_LABELS: Record<string, string> = {
  combinedABC: "ABC-рейтинг",
  barcode: "Баркод",
  wbArticle: "Артикул WB",
  brandName: "Бренд",
  productType: "Категория",
  sellersArticle: "Артикул поставщика",
  size: "Размер",
  categoryRevenue: "ABC по выручке",
  successfulSales: "Успешные продажи",
  averageRetailPrice: "Средняя розничная цена",
  retailPriceSum: "Розничная выручка",
  percentageTotalRevenue: "Доля в общей выручке",
  commissionWb: "Комиссия WB",
  commissionWbPercent: "Комиссия WB, %",
  acquiringFee: "Эквайринг",
  percentageBankCommissionAmount: "Комиссия банка, %",
  acquiringShareRevenue: "Доля эквайринга в выручке",
  logistics: "Логистика",
  logisticsShareRevenue: "Доля логистики",
  paidStorage: "Платное хранение",
  paidStorageShareRevenue: "Доля хранения",
  paidAcceptances: "Платная приемка",
  paidAcceptancesShareRevenue: "Доля приемки",
  costPrice: "Себестоимость",
  costPriceShareRevenue: "Доля себестоимости",
  directCosts: "Прямые затраты",
  marginBeforeAdvertising: "Маржа до рекламы",
  marginality: "Маржинальность",
  marginPercentage: "Доля общей маржи",
  externalAdvertising: "Внешняя реклама",
  internalAdvertising: "Внутренняя реклама",
  drrRetail: "ДРР розничная",
  drrClient: "ДРР клиентская",
  chargeReview: "Списание за отзыв",
  marginAfterAdvertising: "Маржа после рекламы",
  marginalityAfterAdvertising: "Маржинальность после рекламы",
  nds: "НДС",
  tax: "Налог",
  marginAfterTaxes: "Маржа после налогов",
  marginalityAfterTaxes: "Маржинальность после налогов",
  kpiManager: "KPI менеджеру",
  finalMarginNds: "Итоговая маржа с НДС",
  marginalityFinalNds: "Итоговая маржинальность с НДС",
  finalMarginWithoutNds: "Итоговая маржа без НДС",
  marginalityFinaWithoutlNds: "Маржинальность без НДС",
  finalMargin: "Итоговая маржа",
  marginalityFinalMargin: "Итоговая маржинальность",
  numberSalesWithReturns: "Продажи с возвратами",
  revenueSales: "Выручка продажи",
  shareRetailAmount: "Доля в розничной выручке",
  shareSalesSuccessfulSales: "Доля в успешных продажах",
  markupTopCheck: "Наценка от верхнего чека",
  retailAmount: "Розничная сумма",
  categoryMargin: "ABC по марже",
  grossMargin: "Валовая маржа",
  categoryFinalMargin: "ABC по итоговой марже",
  marginPercentageAfterAdvertising: "Маржа после рекламы, %",
  marginPercentageAdvertising: "Маржа по рекламе, %",
  advertisingPercentage: "Доля рекламных затрат",
  accumulatedInterestAfterAd: "Накопленный % после рекламы",
};

export const DEFAULT_ABC_COLUMN_VISIBILITY: Record<string, boolean> =
  Object.fromEntries(Object.keys(ABC_COLUMN_LABELS).map((key) => [key, true]));

export const FOCUSED_ABC_COLUMNS = [
  "combinedABC",
  "barcode",
  "wbArticle",
  "brandName",
  "categoryRevenue",
  "categoryMargin",
  "categoryFinalMargin",
  "retailPriceSum",
  "marginBeforeAdvertising",
  "finalMargin",
  "successfulSales",
] as const;

export const getABCReportTypeLabel = (reportType: ABCReportType) =>
  ABC_REPORT_TYPE_LABELS[reportType];
