import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import type {
  ABCBackendGeneralTotals,
  ABCGeneralTotals,
  ABCReportType,
  Abc,
} from "@/types/types";

const ERRORS = {
  missingDates:
    "\u041d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u044b \u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u044b dateFrom/dateTo",
  notAuthorized:
    "\u041d\u0435 \u0430\u0432\u0442\u043e\u0440\u0438\u0437\u043e\u0432\u0430\u043d",
  abcData:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u043b\u0443\u0447\u0438\u0442\u044c \u0434\u0430\u043d\u043d\u044b\u0435 ABC",
  backendUrl: "Backend URL not defined",
  server:
    "\u0412\u043d\u0443\u0442\u0440\u0435\u043d\u043d\u044f\u044f \u043e\u0448\u0438\u0431\u043a\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430",
} as const;

const getRequiredHeader = (headers: Headers, name: string) =>
  headers.get(name)?.trim() ?? "";

type BackendPayload = {
  payload: unknown;
  rawText: string;
};

type BackendResult = BackendPayload & {
  ok: boolean;
  status: number;
  url: string;
};

type DateRange = {
  dateFrom: string;
  dateTo: string;
};

type BackendFailure = {
  result: BackendResult;
  range: DateRange;
};

type RawABCTotals = Partial<ABCGeneralTotals & ABCBackendGeneralTotals>;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIMEOUT_PATTERN = /timeout|time.?out|Превышено время ожидания/i;

const IDENTITY_FIELDS = [
  "barcode",
  "wbArticle",
  "brandName",
  "productType",
  "sellersArticle",
  "size",
] as const;

const SUM_ITEM_FIELDS = [
  "successfulSales",
  "retailPriceSum",
  "commissionWb",
  "acquiringFee",
  "logistics",
  "paidStorage",
  "paidAcceptances",
  "costPrice",
  "directCosts",
  "marginBeforeAdvertising",
  "externalAdvertising",
  "internalAdvertising",
  "chargeReview",
  "marginAfterAdvertising",
  "nds",
  "tax",
  "marginAfterTaxes",
  "kpiManager",
  "finalMarginNds",
  "finalMarginWithoutNds",
  "finalMargin",
  "numberSalesWithReturns",
  "revenueSales",
  "grossMargin",
] as const satisfies Array<keyof Abc>;

const TOTAL_FIELDS = [
  ["GeneralRetailPrice", "generalRetailPrice"],
  ["GeneralRetailAmount", "generalRetailAmount"],
  ["GeneralSuccessfulSales", "generalSuccessfulSales"],
  ["GeneralLogistic", "generalLogistic"],
  ["GeneralCommissionPercent", "generalCommissionPercent"],
  ["GeneralAcquiring", "generalAcquiring"],
  ["GeneralPaidStorage", "generalPaidStorage"],
  ["GeneralMarginBeforeAdvertising", "generalMarginBeforeAdvertising"],
] as const satisfies Array<
  [keyof ABCGeneralTotals, keyof ABCBackendGeneralTotals]
>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown) {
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
}

function roundMetric(value: number) {
  return Math.round(value * 100) / 100;
}

function dividePercent(numerator: number, denominator: number) {
  return denominator ? roundMetric((numerator / denominator) * 100) : 0;
}

function formatDateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

function parseDateOnly(value: string) {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function getMonthlyRanges(dateFrom: string, dateTo: string): DateRange[] {
  const start = parseDateOnly(dateFrom);
  const end = parseDateOnly(dateTo);

  if (!start || !end || start > end) {
    return [];
  }

  const ranges: DateRange[] = [];
  let cursor = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1),
  );

  while (cursor <= end) {
    const monthStart = new Date(cursor);
    const monthEnd = new Date(
      Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0),
    );
    const rangeStart = monthStart < start ? start : monthStart;
    const rangeEnd = monthEnd > end ? end : monthEnd;

    ranges.push({
      dateFrom: formatDateOnly(rangeStart),
      dateTo: formatDateOnly(rangeEnd),
    });

    cursor = new Date(
      Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
    );
  }

  return ranges;
}

function splitDateRange(dateFrom: string, dateTo: string): DateRange[] {
  const start = parseDateOnly(dateFrom);
  const end = parseDateOnly(dateTo);

  if (!start || !end || start >= end) {
    return [];
  }

  const midTime =
    start.getTime() + Math.floor((end.getTime() - start.getTime()) / 2);
  const leftEnd = new Date(midTime);
  const rightStart = new Date(leftEnd);
  rightStart.setUTCDate(rightStart.getUTCDate() + 1);

  return [
    {
      dateFrom: formatDateOnly(start),
      dateTo: formatDateOnly(leftEnd),
    },
    {
      dateFrom: formatDateOnly(rightStart),
      dateTo: formatDateOnly(end),
    },
  ];
}

async function readBackendPayload(response: Response): Promise<BackendPayload> {
  const rawText = (await response.text()).trim();

  if (!rawText) {
    return { payload: null, rawText };
  }

  try {
    return {
      payload: JSON.parse(rawText) as unknown,
      rawText,
    };
  } catch {
    return {
      payload: rawText,
      rawText,
    };
  }
}

function getBackendErrorText(result: Pick<BackendResult, "payload" | "rawText">) {
  if (typeof result.payload === "string") {
    return result.payload;
  }

  if (isRecord(result.payload)) {
    const message =
      result.payload.message ?? result.payload.error ?? result.payload.title;

    if (typeof message === "string") {
      return message;
    }
  }

  return result.rawText;
}

function isTimeoutResult(result: BackendResult) {
  return (
    [400, 502, 504].includes(result.status) &&
    TIMEOUT_PATTERN.test(getBackendErrorText(result))
  );
}

function extractItems(payload: unknown): Abc[] {
  if (Array.isArray(payload)) {
    return payload as Abc[];
  }

  if (!isRecord(payload)) {
    return [];
  }

  if (Array.isArray(payload.items)) {
    return payload.items as Abc[];
  }

  if (Array.isArray(payload.Items)) {
    return payload.Items as Abc[];
  }

  return [];
}

function extractTotals(payload: unknown): RawABCTotals | null {
  if (!isRecord(payload)) {
    return null;
  }

  const totals = payload.totals ?? payload.Totals;

  return isRecord(totals) ? (totals as RawABCTotals) : null;
}

function getTotalValue(
  totals: RawABCTotals,
  legacyKey: keyof ABCGeneralTotals,
  backendKey: keyof ABCBackendGeneralTotals,
) {
  return toNumber(totals[legacyKey] ?? totals[backendKey]);
}

function createEmptyTotals(): ABCGeneralTotals {
  return {
    GeneralRetailPrice: 0,
    GeneralRetailAmount: 0,
    GeneralSuccessfulSales: 0,
    GeneralLogistic: 0,
    GeneralCommissionPercent: 0,
    GeneralAcquiring: 0,
    GeneralPaidStorage: 0,
    GeneralMarginBeforeAdvertising: 0,
  };
}

function addTotals(target: ABCGeneralTotals, source: RawABCTotals | null) {
  if (!source) {
    return;
  }

  for (const [legacyKey, backendKey] of TOTAL_FIELDS) {
    target[legacyKey] += getTotalValue(source, legacyKey, backendKey);
  }
}

function getItemKey(item: Abc, reportType: ABCReportType) {
  if (reportType === "ProductType") {
    return item.productType ?? item.brandName ?? "unknown";
  }

  if (reportType === "Article") {
    return [
      item.wbArticle,
      item.sellersArticle,
      item.brandName,
      item.productType,
    ].join("|");
  }

  return [
    item.barcode,
    item.wbArticle,
    item.sellersArticle,
    item.size,
  ].join("|");
}

function categorizeByShare(
  items: Abc[],
  valueSelector: (item: Abc) => number,
  assign: (item: Abc, category: string, share: number) => void,
) {
  const positiveItems = items
    .filter((item) => valueSelector(item) > 0)
    .sort((left, right) => valueSelector(right) - valueSelector(left));
  const total = positiveItems.reduce(
    (sum, item) => sum + valueSelector(item),
    0,
  );
  let accumulated = 0;

  for (const item of positiveItems) {
    const share = dividePercent(valueSelector(item), total);
    accumulated += share;

    assign(
      item,
      accumulated <= 80 ? "A" : accumulated <= 95 ? "B" : "C",
      share,
    );
  }

  for (const item of items) {
    if (valueSelector(item) <= 0) {
      assign(item, "C", 0);
    }
  }
}

function aggregateABCResults(
  results: BackendResult[],
  reportType: ABCReportType,
) {
  const totals = createEmptyTotals();
  const itemsByKey = new Map<string, Abc>();

  for (const result of results) {
    addTotals(totals, extractTotals(result.payload));

    for (const item of extractItems(result.payload)) {
      const key = getItemKey(item, reportType);
      const current = itemsByKey.get(key);

      if (!current) {
        itemsByKey.set(key, { ...item });
        continue;
      }

      for (const field of IDENTITY_FIELDS) {
        if (current[field] == null && item[field] != null) {
          (current as unknown as Record<string, unknown>)[field] = item[field];
        }
      }

      for (const field of SUM_ITEM_FIELDS) {
        current[field] = toNumber(current[field]) + toNumber(item[field]);
      }
    }
  }

  const items = [...itemsByKey.values()];

  if (!totals.GeneralRetailPrice) {
    totals.GeneralRetailPrice = items.reduce(
      (sum, item) => sum + toNumber(item.retailPriceSum),
      0,
    );
  }

  if (!totals.GeneralRetailAmount) {
    totals.GeneralRetailAmount = items.reduce(
      (sum, item) => sum + toNumber(item.revenueSales),
      0,
    );
  }

  if (!totals.GeneralSuccessfulSales) {
    totals.GeneralSuccessfulSales = items.reduce(
      (sum, item) => sum + toNumber(item.successfulSales),
      0,
    );
  }

  for (const item of items) {
    const retailPriceSum = toNumber(item.retailPriceSum);
    const revenueSales = toNumber(item.revenueSales);
    const successfulSales = toNumber(item.successfulSales);
    const salesWithReturns = toNumber(item.numberSalesWithReturns);
    const commissionWb = toNumber(item.commissionWb);
    const acquiringFee = toNumber(item.acquiringFee);
    const logistics = toNumber(item.logistics);
    const paidStorage = toNumber(item.paidStorage);
    const paidAcceptances = toNumber(item.paidAcceptances);
    const costPrice = toNumber(item.costPrice);
    const marginBeforeAdvertising = toNumber(item.marginBeforeAdvertising);
    const marginAfterAdvertising = toNumber(item.marginAfterAdvertising);
    const finalMargin = toNumber(item.finalMargin);

    item.averageRetailPrice = successfulSales
      ? roundMetric(retailPriceSum / successfulSales)
      : 0;
    item.retailAmount = successfulSales
      ? roundMetric(revenueSales / successfulSales)
      : 0;
    item.percentageTotalRevenue = dividePercent(
      retailPriceSum,
      totals.GeneralRetailPrice,
    );
    item.shareRetailAmount = dividePercent(
      revenueSales,
      totals.GeneralRetailAmount,
    );
    item.shareSalesSuccessfulSales = dividePercent(
      successfulSales,
      salesWithReturns,
    );
    item.commissionWbPercent = dividePercent(commissionWb, retailPriceSum);
    item.percentageBankCommissionAmount = dividePercent(
      acquiringFee,
      revenueSales,
    );
    item.acquiringShareRevenue = dividePercent(acquiringFee, retailPriceSum);
    item.logisticsShareRevenue = dividePercent(logistics, retailPriceSum);
    item.paidStorageShareRevenue = dividePercent(paidStorage, retailPriceSum);
    item.paidAcceptancesShareRevenue = dividePercent(
      paidAcceptances,
      retailPriceSum,
    );
    item.costPriceShareRevenue = dividePercent(costPrice, retailPriceSum);
    item.marginalityAfterAdvertising = dividePercent(
      marginAfterAdvertising,
      retailPriceSum,
    );
    item.marginalityFinalMargin = dividePercent(finalMargin, retailPriceSum);
    item.marginalityFinalNds = item.marginalityFinalMargin;
    item.marginalityFinaWithoutlNds = item.marginalityFinalMargin;
    item.marginalityAfterTaxes = item.marginalityFinalMargin;
    item.marginPercentageAfterAdvertising = dividePercent(
      marginAfterAdvertising,
      revenueSales,
    );
    item.marginPercentageAdvertising = item.marginPercentageAfterAdvertising;
    item.marginality = dividePercent(marginBeforeAdvertising, revenueSales);
  }

  categorizeByShare(items, (item) => toNumber(item.retailPriceSum), (item, category, share) => {
    item.categoryRevenue = category;
    item.percentageTotalRevenue = share;
  });
  categorizeByShare(items, (item) => toNumber(item.grossMargin), (item, category, share) => {
    item.categoryMargin = category;
    item.marginPercentage = share;
  });
  categorizeByShare(items, (item) => toNumber(item.finalMargin), (item, category) => {
    item.categoryFinalMargin = category;
  });

  return {
    items,
    totals: {
      generalRetailPrice: roundMetric(totals.GeneralRetailPrice),
      generalRetailAmount: roundMetric(totals.GeneralRetailAmount),
      generalSuccessfulSales: roundMetric(totals.GeneralSuccessfulSales),
      generalLogistic: roundMetric(totals.GeneralLogistic),
      generalCommissionPercent: roundMetric(totals.GeneralCommissionPercent),
      generalAcquiring: roundMetric(totals.GeneralAcquiring),
      generalPaidStorage: roundMetric(totals.GeneralPaidStorage),
      generalMarginBeforeAdvertising: roundMetric(
        totals.GeneralMarginBeforeAdvertising,
      ),
    },
  };
}

const buildBackendUrl = (
  reportType: ABCReportType,
  req: Request,
  dateFrom: string,
  dateTo: string,
) => {
  const { searchParams } = new URL(req.url);
  const backendUrl = new URL(
    `/finapi/ABC/${reportType}`,
    getReportBackendBaseUrl(),
  );

  backendUrl.searchParams.set("tax", searchParams.get("tax") ?? "0");
  backendUrl.searchParams.set(
    "kpiManager",
    searchParams.get("kpiManager") ?? "0",
  );
  backendUrl.searchParams.set("view", searchParams.get("view") ?? "Default");

  return backendUrl;
};

async function fetchABCBackend(
  reportType: ABCReportType,
  req: Request,
  dateFrom: string,
  dateTo: string,
  headers: HeadersInit,
): Promise<BackendResult> {
  const backendUrl = buildBackendUrl(reportType, req, dateFrom, dateTo);
  
  console.log(`[API ABC ${reportType}] Fetching from backend:`, {
    url: backendUrl.toString(),
    headers: {
      dateFrom: headers.dateFrom,
      dateTo: headers.dateTo,
      accept: headers.accept,
      Authorization: headers.Authorization ? "Bearer ****" : "missing",
    },
  });

  const response = await fetch(backendUrl, {
    method: "GET",
    cache: "no-store",
    headers,
  });
  const backendPayload = await readBackendPayload(response);

  console.log(`[API ABC ${reportType}] Backend response:`, {
    status: response.status,
    ok: response.ok,
    payloadType: typeof backendPayload.payload,
  });

  return {
    ok: response.ok,
    status: response.status,
    url: backendUrl.toString(),
    ...backendPayload,
  };
}

function buildABCErrorResponse(
  reportType: ABCReportType,
  result: BackendResult,
  dateFrom: string,
  dateTo: string,
) {
  console.error(`[API ABC ${reportType}] Backend error:`, {
    status: result.status,
    url: result.url,
    dateFrom,
    dateTo,
    details: result.rawText,
  });

  return NextResponse.json(
    {
      error: ERRORS.abcData,
      details: result.payload ?? result.rawText,
      backendStatus: result.status,
      dateFrom,
      dateTo,
    },
    { status: result.status },
  );
}

async function fetchABCBackendRange(
  reportType: ABCReportType,
  req: Request,
  range: DateRange,
  headers: HeadersInit,
) {
  return fetchABCBackend(reportType, req, range.dateFrom, range.dateTo, {
    ...headers,
    dateFrom: range.dateFrom,
    dateTo: range.dateTo,
  });
}

async function fetchABCBackendWithAdaptiveFallback(
  reportType: ABCReportType,
  req: Request,
  range: DateRange,
  headers: HeadersInit,
  results: BackendResult[],
): Promise<BackendFailure | null> {
  const result = await fetchABCBackendRange(reportType, req, range, headers);

  if (result.ok) {
    results.push(result);
    return null;
  }

  if (!isTimeoutResult(result)) {
    return { result, range };
  }

  const splitRanges = splitDateRange(range.dateFrom, range.dateTo);

  if (!splitRanges.length) {
    return { result, range };
  }

  for (const splitRange of splitRanges) {
    const failure = await fetchABCBackendWithAdaptiveFallback(
      reportType,
      req,
      splitRange,
      headers,
      results,
    );

    if (failure) {
      return failure;
    }
  }

  return null;
}

export async function proxyABCReport(
  req: Request,
  reportType: ABCReportType,
) {
  try {
    // Log incoming headers for debugging
    console.log("[API ABC] Incoming headers:", {
      dateFrom: req.headers.get("dateFrom") || req.headers.get("datefrom"),
      dateTo: req.headers.get("dateTo") || req.headers.get("dateto"),
    });

    const dateFrom = getRequiredHeader(req.headers, "dateFrom") ||
      getRequiredHeader(req.headers, "datefrom");
    const dateTo = getRequiredHeader(req.headers, "dateTo") ||
      getRequiredHeader(req.headers, "dateto");

    if (!dateFrom || !dateTo) {
      console.error("[API ABC] Missing dates:", { dateFrom, dateTo });
      return NextResponse.json({ error: ERRORS.missingDates }, { status: 400 });
    }

    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: ERRORS.notAuthorized }, { status: 401 });
    }

    const backendHeaders: HeadersInit = {
      dateFrom,
      dateTo,
      accept: "*/*",
      Authorization: `Bearer ${token}`,
    };

    const primaryResult = await fetchABCBackend(
      reportType,
      req,
      dateFrom,
      dateTo,
      backendHeaders,
    );

    if (primaryResult.ok) {
      return NextResponse.json(primaryResult.payload);
    }

    const ranges = getMonthlyRanges(dateFrom, dateTo);

    if (ranges.length > 1 && isTimeoutResult(primaryResult)) {
      const rangeResults: BackendResult[] = [];

      for (const range of ranges) {
        const failure = await fetchABCBackendWithAdaptiveFallback(
          reportType,
          req,
          range,
          backendHeaders,
          rangeResults,
        );

        if (failure) {
          return buildABCErrorResponse(
            reportType,
            failure.result,
            failure.range.dateFrom,
            failure.range.dateTo,
          );
        }
      }

      return NextResponse.json(
        aggregateABCResults(rangeResults, reportType),
      );
    }

    return buildABCErrorResponse(reportType, primaryResult, dateFrom, dateTo);
  } catch (error) {
    console.error(`[API ABC ${reportType}] Server error:`, error);
    return NextResponse.json({ error: ERRORS.server }, { status: 500 });
  }
}
