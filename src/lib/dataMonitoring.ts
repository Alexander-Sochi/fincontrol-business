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
    description: "Рабочая интеграция с выгрузкой семи отчетов в Excel.",
    enabled: true,
  },
  {
    value: "ozon",
    label: "Ozon",
    description: "Источник показывает раздел в интерфейсе, но API еще не реализован.",
    enabled: false,
  },
] as const;

export type MarketplaceCode =
  (typeof DATA_MONITORING_MARKETPLACES)[number]["value"];

export const WB_REPORTS_BY_CODE = {
  salesReport: {
    label: "Продажи и возвраты",
    description: "Базовый отчет по продажам и возвратам Wildberries.",
    routeSegment: "SalesReport",
  },
  paidAcceptances: {
    label: "Платная приемка",
    description: "Затраты на платную приемку по данным WB.",
    routeSegment: "PaidAcceptances",
  },
  paidStorage: {
    label: "Платное хранение",
    description: "Отчет по расходам на хранение остатков.",
    routeSegment: "PaidStorage",
  },
  realizedSalesReport: {
    label: "Реализации (недельный)",
    description: "Недельная реализация продаж и возвратов.",
    routeSegment: "RealizedSalesReport",
  },
  warehouseReport: {
    label: "Складские остатки",
    description: "Состояние остатков на складах Wildberries.",
    routeSegment: "WarehouseReport",
  },
  realizedSalesReportDaily: {
    label: "Реализации (дневной)",
    description: "Дневная детализация реализованных продаж.",
    routeSegment: "RealizedSalesReportDaily",
  },
  advertisementPeriod: {
    label: "История затрат",
    description: "Расходы на рекламу и продвижение за выбранный период.",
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
    description: "В разработке",
    disabled: true,
  },
  {
    value: "realizationReport",
    label: "Отчет по реализации",
    description: "В разработке",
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
