import {
  ABCBackendGeneralTotals,
  ABCBackendReportResult,
  ABCGeneralTotals,
  ABCReportResult,
  Abc,
  StrictFiltersABC,
  ABCReportType,
  OzonAbcReport,
  OzonAbcReportResult,
} from "@/types/types";
import { subMonths, endOfMonth, startOfMonth, format } from "date-fns";

const isAbortError = (error: unknown) =>
  error instanceof Error && error.name === "AbortError";

type LegacyABCReportResult = Partial<ABCReportResult>;
type RawABCReportResult = ABCBackendReportResult & LegacyABCReportResult;
type RawABCTotals = Partial<ABCGeneralTotals & ABCBackendGeneralTotals>;
type ApiErrorPayload = {
  message?: unknown;
  error?: unknown;
  title?: unknown;
  details?: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const normalizeNumber = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(",", ".").trim());

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 0;
};

const getTotalValue = (
  totals: RawABCTotals,
  legacyKey: keyof ABCGeneralTotals,
  backendKey: keyof ABCBackendGeneralTotals,
) => normalizeNumber(totals[legacyKey] ?? totals[backendKey]);

const normalizeTotals = (totals: unknown): ABCGeneralTotals | null => {
  if (!isRecord(totals)) {
    return null;
  }

  const rawTotals = totals as RawABCTotals;

  return {
    GeneralRetailPrice: getTotalValue(
      rawTotals,
      "GeneralRetailPrice",
      "generalRetailPrice",
    ),
    GeneralRetailAmount: getTotalValue(
      rawTotals,
      "GeneralRetailAmount",
      "generalRetailAmount",
    ),
    GeneralSuccessfulSales: getTotalValue(
      rawTotals,
      "GeneralSuccessfulSales",
      "generalSuccessfulSales",
    ),
    GeneralLogistic: getTotalValue(
      rawTotals,
      "GeneralLogistic",
      "generalLogistic",
    ),
    GeneralCommissionPercent: getTotalValue(
      rawTotals,
      "GeneralCommissionPercent",
      "generalCommissionPercent",
    ),
    GeneralAcquiring: getTotalValue(
      rawTotals,
      "GeneralAcquiring",
      "generalAcquiring",
    ),
    GeneralPaidStorage: getTotalValue(
      rawTotals,
      "GeneralPaidStorage",
      "generalPaidStorage",
    ),
    GeneralMarginBeforeAdvertising: getTotalValue(
      rawTotals,
      "GeneralMarginBeforeAdvertising",
      "generalMarginBeforeAdvertising",
    ),
  };
};

const normalizeABCReportResult = (payload: unknown): ABCReportResult => {
  if (!isRecord(payload)) {
    return {
      Items: [],
      Totals: null,
    };
  }

  const report = payload as RawABCReportResult;
  const items = Array.isArray(report.Items)
    ? report.Items
    : Array.isArray(report.items)
      ? report.items
      : [];

  return {
    Items: items,
    Totals: normalizeTotals(report.Totals ?? report.totals),
  };
};

const getOzonServiceTotal = (
  report: OzonAbcReport,
  matcher?: (name: string) => boolean,
) =>
  (report.services ?? []).reduce((sum, service) => {
    const serviceName = String(service.serviceName ?? "").toLowerCase();

    if (matcher && !matcher(serviceName)) {
      return sum;
    }

    return sum + normalizeNumber(service.totalPrice);
  }, 0);

const getPercent = (value: number, base: number) =>
  base !== 0 ? (value / base) * 100 : 0;

const assignOzonCategory = (
  items: Abc[],
  selector: (item: Abc) => number | null | undefined,
  key: "categoryRevenue" | "categoryMargin" | "categoryFinalMargin",
) => {
  const sortedItems = [...items].sort(
    (left, right) =>
      normalizeNumber(selector(right)) - normalizeNumber(selector(left)),
  );
  const total = sortedItems.reduce(
    (sum, item) => sum + Math.max(0, normalizeNumber(selector(item))),
    0,
  );
  let accumulated = 0;

  sortedItems.forEach((item) => {
    const value = Math.max(0, normalizeNumber(selector(item)));

    if (total <= 0 || value <= 0) {
      item[key] = "C";
      return;
    }

    accumulated += value;
    const accumulatedPercent = (accumulated / total) * 100;

    item[key] =
      accumulatedPercent <= 80 ? "A" : accumulatedPercent <= 95 ? "B" : "C";
  });
};

const normalizeOzonAbcReports = (reports: OzonAbcReport[]) => {
  const totalSales = reports.reduce(
    (sum, report) => sum + normalizeNumber(report.netSales),
    0,
  );

  const items = reports.map<Abc>((report) => {
    const sku = String(report.sku ?? "");
    const netSales = normalizeNumber(report.netSales);
    const netCommission = normalizeNumber(report.netCommission);
    const servicesTotal = getOzonServiceTotal(report);
    const logistics = getOzonServiceTotal(report, (name) =>
      name.includes("логист"),
    );
    const paidStorage = getOzonServiceTotal(report, (name) =>
      name.includes("хран"),
    );
    const paidAcceptances = getOzonServiceTotal(
      report,
      (name) =>
        name.includes("прием") ||
        name.includes("приём") ||
        name.includes("accept"),
    );
    const directCosts = netCommission + servicesTotal;
    const margin = netSales - directCosts;

    return {
      barcode: sku,
      wbArticle: sku,
      brandName: "Ozon",
      productType: report.itemName,
      sellersArticle: report.itemName,
      size: null,
      retailPriceSum: netSales,
      revenueSales: netSales,
      retailAmount: netSales,
      successfulSales: normalizeNumber(report.netQuantity),
      numberSalesWithReturns: normalizeNumber(report.netQuantity),
      percentageTotalRevenue: getPercent(netSales, totalSales),
      commissionWb: netCommission,
      commissionWbPercent: getPercent(netCommission, netSales),
      logistics,
      logisticsShareRevenue: getPercent(logistics, netSales),
      paidStorage,
      paidStorageShareRevenue: getPercent(paidStorage, netSales),
      paidAcceptances,
      paidAcceptancesShareRevenue: getPercent(paidAcceptances, netSales),
      directCosts,
      marginBeforeAdvertising: margin,
      grossMargin: margin,
      marginPercentage: getPercent(margin, netSales),
      marginality: getPercent(margin, netSales),
      finalMargin: margin,
      marginalityFinalMargin: getPercent(margin, netSales),
      marginAfterAdvertising: margin,
      marginalityAfterAdvertising: getPercent(margin, netSales),
      marginAfterTaxes: margin,
      marginalityAfterTaxes: getPercent(margin, netSales),
      finalMarginNds: margin,
      marginalityFinalNds: getPercent(margin, netSales),
      finalMarginWithoutNds: margin,
      marginalityFinaWithoutlNds: getPercent(margin, netSales),
      drrRetail: 0,
      externalAdvertising: 0,
      internalAdvertising: 0,
      acquiringFee: 0,
      acquiringShareRevenue: 0,
      costPrice: 0,
      costPriceShareRevenue: 0,
    };
  });

  assignOzonCategory(items, (item) => item.retailPriceSum, "categoryRevenue");
  assignOzonCategory(
    items,
    (item) => item.marginBeforeAdvertising,
    "categoryMargin",
  );
  assignOzonCategory(items, (item) => item.finalMargin, "categoryFinalMargin");

  return items;
};

export const normalizeOzonABCReportResult = (
  payload: unknown,
): ABCReportResult => {
  if (!isRecord(payload)) {
    return {
      Items: [],
      Totals: null,
    };
  }

  const report = payload as Partial<OzonAbcReportResult>;
  const reports = Array.isArray(report.reports) ? report.reports : [];
  const items = normalizeOzonAbcReports(reports);

  return {
    Items: items,
    Totals: {
      GeneralRetailPrice: items.reduce(
        (sum, item) => sum + normalizeNumber(item.retailPriceSum),
        0,
      ),
      GeneralRetailAmount: items.reduce(
        (sum, item) => sum + normalizeNumber(item.retailAmount),
        0,
      ),
      GeneralSuccessfulSales: items.reduce(
        (sum, item) => sum + normalizeNumber(item.successfulSales),
        0,
      ),
      GeneralLogistic: items.reduce(
        (sum, item) => sum + normalizeNumber(item.logistics),
        0,
      ),
      GeneralCommissionPercent: items.reduce(
        (sum, item) => sum + normalizeNumber(item.commissionWb),
        0,
      ),
      GeneralAcquiring: 0,
      GeneralPaidStorage: items.reduce(
        (sum, item) => sum + normalizeNumber(item.paidStorage),
        0,
      ),
      GeneralMarginBeforeAdvertising: items.reduce(
        (sum, item) => sum + normalizeNumber(item.marginBeforeAdvertising),
        0,
      ),
    },
  };
};

const EMPTY_ABC_REPORT: ABCReportResult = {
  Items: [],
  Totals: null,
};

const parseErrorPayload = (text: string) => {
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
};

const extractErrorMessage = (payload: unknown): string => {
  if (typeof payload === "string") {
    return payload;
  }

  if (!isRecord(payload)) {
    return "";
  }

  const errorPayload = payload as ApiErrorPayload;
  const candidates = [
    errorPayload.message,
    errorPayload.error,
    errorPayload.title,
    isRecord(errorPayload.details) ? errorPayload.details.message : null,
    typeof errorPayload.details === "string" ? errorPayload.details : null,
  ];

  return candidates
    .filter((value): value is string => typeof value === "string")
    .join(" ");
};

const isNoRecordsError = (payload: unknown) =>
  extractErrorMessage(payload)
    .toLowerCase()
    .includes("записей за период не найдено");

/**
 * Получение ABC отчёта за прошлый месяц
 */
export const fetchABC = async (
  reportType: ABCReportType,
  filters: StrictFiltersABC,
  signal?: AbortSignal,
) => {
  const now = new Date();

  const dateFrom = format(startOfMonth(subMonths(now, 1)), "yyyy-MM-dd");
  const dateTo = format(endOfMonth(subMonths(now, 1)), "yyyy-MM-dd");

  return fetchABCWithDate(reportType, dateFrom, dateTo, filters, signal);
};

/**
 * Получение данных ABC с указанного периода
 */
export const fetchABCWithDate = async (
  reportType: ABCReportType,
  dateFrom: string,
  dateTo: string,
  filters: StrictFiltersABC,
  signal?: AbortSignal,
): Promise<ABCReportResult> => {
  try {
    if (filters.source === "ozon") {
      return fetchOzonABCWithDate(dateFrom, dateTo, signal);
    }

    const params = new URLSearchParams({
      tax: filters.tax ?? "0",
      kpiManager: filters.kpiManager ?? "0",
      view: filters.isUnit ? "Unit" : "Default",
    });

    const res = await fetch(`/api/abc/${reportType}?${params.toString()}`, {
      method: "GET",
      signal,
      headers: {
        dateFrom,
        dateTo,
        accept: "*/*",
      },
    });

    if (!res.ok) {
      const text = await res.text();
      const payload = parseErrorPayload(text);

      if (res.status === 400 && isNoRecordsError(payload)) {
        return EMPTY_ABC_REPORT;
      }

      console.error("[fetchABCWithDate] Error response:", text);
      throw new Error(`Ошибка загрузки ABC: ${res.status}`);
    }

    return normalizeABCReportResult(await res.json());
  } catch (error) {
    if (!signal?.aborted && !isAbortError(error)) {
      console.error("[fetchABCWithDate] Fetch error:", error);
    }
    throw error;
  }
};

export const fetchOzonABCWithDate = async (
  dateFrom: string,
  dateTo: string,
  signal?: AbortSignal,
): Promise<ABCReportResult> => {
  const res = await fetch("/api/abc/ozon", {
    method: "GET",
    signal,
    headers: {
      dateFrom,
      dateTo,
      accept: "*/*",
    },
  });

  if (!res.ok) {
    const text = await res.text();
    const payload = parseErrorPayload(text);

    if (res.status === 400 && isNoRecordsError(payload)) {
      return EMPTY_ABC_REPORT;
    }

    console.error("[fetchOzonABCWithDate] Error response:", text);
    throw new Error(`Ошибка загрузки ABC Ozon: ${res.status}`);
  }

  return normalizeOzonABCReportResult(await res.json());
};
