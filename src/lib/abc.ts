import {
  ABCBackendGeneralTotals,
  ABCBackendReportResult,
  ABCGeneralTotals,
  ABCReportResult,
  StrictFiltersABC,
  ABCReportType,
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
  extractErrorMessage(payload).toLowerCase().includes(
    "записей за период не найдено",
  );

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
