import { addDays, startOfMonth, subMonths } from "date-fns";

export type AvailablePeriod = {
  minDate?: string | null;
  maxDate?: string | null;
  countRecords?: number | string | null;
};

export const DATA_MONITORING_MARKETPLACES = [
  {
    value: "wb",
    label: "Wildberries",
    description: "Доступно сейчас",
    enabled: true,
  },
  {
    value: "ozon",
    label: "Ozon",
    description: "Скоро добавим",
    enabled: false,
  },
] as const;

export type MarketplaceCode =
  (typeof DATA_MONITORING_MARKETPLACES)[number]["value"];

export const WB_REPORTS_BY_CODE = {
  salesReport: {
    label: "Продажи и возвраты",
    description: "Продажи и возвраты за выбранный период.",
    routeSegment: "SalesReport",
  },
  paidAcceptances: {
    label: "Платная приемка",
    description: "Расходы на платную приемку.",
    routeSegment: "PaidAcceptances",
  },
  paidStorage: {
    label: "Платное хранение",
    description: "Расходы на хранение товаров.",
    routeSegment: "PaidStorage",
  },
  realizedSalesReport: {
    label: "Реализации (недельный)",
    description: "Недельный отчет по реализациям.",
    routeSegment: "RealizedSalesReport",
  },
  warehouseReport: {
    label: "Складские остатки",
    description: "Остатки на складах.",
    routeSegment: "WarehouseReport",
  },
  sellerWarehouses: {
    label: "Остатки на складах продавца",
    description: "Остатки товаров на складах продавца.",
    routeSegment: "SellerWarehouseReport",
  },
  wbStockHistoryOnDate: {
    label: "Отчёт Остатки WB На Дату",
    description: "Готовый Excel-файл из подготовленного snapshot остатков WB за выбранную дату.",
    routeSegment: "WbStockHistoryReport",
  },
  realizedSalesReportDaily: {
    label: "Реализации (дневной)",
    description: "Дневной отчет по реализациям.",
    routeSegment: "RealizedSalesReportDaily",
  },
  advertisementPeriod: {
    label: "История затрат",
    description: "Расходы на рекламу за период.",
    routeSegment: "Advertisement",
  },
} as const;

export type WbReportCode = keyof typeof WB_REPORTS_BY_CODE;
type WbReportDefinition = (typeof WB_REPORTS_BY_CODE)[WbReportCode];
export type WbReportRouteSegment = WbReportDefinition["routeSegment"];

export const WB_REPORT_ORDER = [
  "salesReport",
  "paidAcceptances",
  "paidStorage",
  "realizedSalesReport",
  "warehouseReport",
  "sellerWarehouses",
  "wbStockHistoryOnDate",
  "realizedSalesReportDaily",
  "advertisementPeriod",
] as const satisfies readonly WbReportCode[];

export const WB_REPORTS_BY_ROUTE_SEGMENT: Record<
  WbReportRouteSegment,
  WbReportDefinition & { code: WbReportCode }
> = {
  SalesReport: {
    code: "salesReport",
    ...WB_REPORTS_BY_CODE.salesReport,
  },
  PaidAcceptances: {
    code: "paidAcceptances",
    ...WB_REPORTS_BY_CODE.paidAcceptances,
  },
  PaidStorage: {
    code: "paidStorage",
    ...WB_REPORTS_BY_CODE.paidStorage,
  },
  RealizedSalesReport: {
    code: "realizedSalesReport",
    ...WB_REPORTS_BY_CODE.realizedSalesReport,
  },
  WarehouseReport: {
    code: "warehouseReport",
    ...WB_REPORTS_BY_CODE.warehouseReport,
  },
  SellerWarehouseReport: {
    code: "sellerWarehouses",
    ...WB_REPORTS_BY_CODE.sellerWarehouses,
  },
  WbStockHistoryReport: {
    code: "wbStockHistoryOnDate",
    ...WB_REPORTS_BY_CODE.wbStockHistoryOnDate,
  },
  RealizedSalesReportDaily: {
    code: "realizedSalesReportDaily",
    ...WB_REPORTS_BY_CODE.realizedSalesReportDaily,
  },
  Advertisement: {
    code: "advertisementPeriod",
    ...WB_REPORTS_BY_CODE.advertisementPeriod,
  },
};

const OZON_REPORT_OPTIONS = [
  {
    value: "transactionsList",
    label: "Список транзакций",
    description: "Скоро добавим",
    disabled: true,
  },
  {
    value: "realizationReport",
    label: "Отчет по реализации",
    description: "Скоро добавим",
    disabled: true,
  },
] as const;

export function isWbReportCode(value: string): value is WbReportCode {
  return value in WB_REPORTS_BY_CODE;
}

export function isWbReportRouteSegment(
  value: string,
): value is WbReportRouteSegment {
  return value in WB_REPORTS_BY_ROUTE_SEGMENT;
}

export function isWbBackendXlsxReportCode(
  value: WbReportCode,
): value is "wbStockHistoryOnDate" {
  return value === "wbStockHistoryOnDate";
}

export function isWbSingleDateReportCode(
  value: WbReportCode,
): value is "wbStockHistoryOnDate" {
  return value === "wbStockHistoryOnDate";
}

export function hasWbAvailablePeriod(value: WbReportCode) {
  return !isWbSingleDateReportCode(value);
}

export function getMarketplaceReportOptions(marketplace: MarketplaceCode) {
  if (marketplace === "wb") {
    return WB_REPORT_ORDER.map((code) => ({
      value: code,
      label: WB_REPORTS_BY_CODE[code].label,
      description: WB_REPORTS_BY_CODE[code].description,
      disabled: false,
    }));
  }

  return [...OZON_REPORT_OPTIONS];
}

export function getDefaultDataMonitoringDates(referenceDate = new Date()) {
  const previousMonth = subMonths(referenceDate, 1);
  const startDate = startOfMonth(previousMonth);

  return {
    startDate,
    endDate: addDays(startDate, 1),
  };
}
