import {
  type AvailablePeriod,
  type WbReportCode,
  WB_REPORTS_BY_CODE,
} from "@/lib/dataMonitoring";

export type ReportData = Record<string, unknown>;
export type FetchReportFn = (
  startDate: string,
  endDate: string,
  options?: { signal?: AbortSignal },
) => Promise<ReportData[]>;

type ApiErrorPayload = {
  message?: string;
  error?: string;
  title?: string;
  details?: unknown;
};

function extractApiErrorMessage(payload: unknown, fallback: string) {
  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }

  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const apiPayload = payload as ApiErrorPayload;

  if (typeof apiPayload.message === "string" && apiPayload.message.trim()) {
    return apiPayload.message.trim();
  }

  if (typeof apiPayload.error === "string" && apiPayload.error.trim()) {
    return apiPayload.error.trim();
  }

  if (typeof apiPayload.title === "string" && apiPayload.title.trim()) {
    return apiPayload.title.trim();
  }

  if (typeof apiPayload.details === "string" && apiPayload.details.trim()) {
    return apiPayload.details.trim();
  }

  return fallback;
}

async function requestApi<T>(
  url: string,
  fallbackMessage: string,
  signal?: AbortSignal,
) {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    signal,
  });

  const rawText = (await response.text()).trim();
  let payload: unknown = null;

  if (rawText) {
    try {
      payload = JSON.parse(rawText) as unknown;
    } catch {
      throw new Error("Не удалось получить данные. Попробуйте еще раз.");
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Сессия истекла. Войдите снова.");
    }

    throw new Error(extractApiErrorMessage(payload, fallbackMessage));
  }

  return payload as T;
}

function normalizeAvailablePeriod(payload: unknown): AvailablePeriod {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {};
  }

  const period = payload as Record<string, unknown>;
  const minDate =
    typeof period.minDate === "string" && period.minDate.trim()
      ? period.minDate
      : null;
  const maxDate =
    typeof period.maxDate === "string" && period.maxDate.trim()
      ? period.maxDate
      : null;
  const countRecords =
    typeof period.countRecords === "number" ||
    typeof period.countRecords === "string"
      ? period.countRecords
      : null;

  return {
    minDate,
    maxDate,
    countRecords,
  };
}

export async function fetchWbAvailablePeriod(
  reportCode: WbReportCode,
  signal?: AbortSignal,
) {
  const report = WB_REPORTS_BY_CODE[reportCode];
  const payload = await requestApi<unknown>(
    `/api/reportsWb/${report.routeSegment}/AvailablePeriod`,
    `Не удалось загрузить доступный период отчета «${report.label}».`,
    signal,
  );

  return normalizeAvailablePeriod(payload);
}

export async function fetchWbReportData(
  reportCode: WbReportCode,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
) {
  const report = WB_REPORTS_BY_CODE[reportCode];
  const payload = await requestApi<unknown>(
    `/api/reportsWb/${report.routeSegment}/GetDate?dateFrom=${encodeURIComponent(startDate)}&dateTo=${encodeURIComponent(endDate)}`,
    `Не удалось выгрузить отчет «${report.label}».`,
    signal,
  );

  if (!Array.isArray(payload)) {
    throw new Error("Не удалось подготовить файл. Попробуйте еще раз.");
  }

  return payload as ReportData[];
}

export const reportFetchers: Record<WbReportCode, FetchReportFn> = {
  salesReport: (startDate, endDate, options) =>
    fetchWbReportData("salesReport", startDate, endDate, options?.signal),
  paidAcceptances: (startDate, endDate, options) =>
    fetchWbReportData("paidAcceptances", startDate, endDate, options?.signal),
  paidStorage: (startDate, endDate, options) =>
    fetchWbReportData("paidStorage", startDate, endDate, options?.signal),
  realizedSalesReport: (startDate, endDate, options) =>
    fetchWbReportData(
      "realizedSalesReport",
      startDate,
      endDate,
      options?.signal,
    ),
  warehouseReport: (startDate, endDate, options) =>
    fetchWbReportData("warehouseReport", startDate, endDate, options?.signal),
  realizedSalesReportDaily: (startDate, endDate, options) =>
    fetchWbReportData(
      "realizedSalesReportDaily",
      startDate,
      endDate,
      options?.signal,
    ),
  advertisementPeriod: (startDate, endDate, options) =>
    fetchWbReportData(
      "advertisementPeriod",
      startDate,
      endDate,
      options?.signal,
    ),
};
