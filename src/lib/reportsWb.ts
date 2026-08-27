import {
  type AvailablePeriod,
  type WbReportCode,
  WB_REPORTS_BY_CODE,
  isWbBackendXlsxReportCode,
} from "@/lib/dataMonitoring";

export type ReportData = Record<string, unknown>;
export type DownloadReportFile = {
  blob: Blob;
  fileName: string;
};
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

async function refreshAuthSession(signal?: AbortSignal) {
  try {
    const response = await fetch("/api/auth/refreshToken", {
      method: "GET",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
      },
      signal,
    });

    return response.ok;
  } catch {
    return false;
  }
}

async function requestFile(
  url: string,
  fallbackMessage: string,
  fallbackFileName: string,
  signal?: AbortSignal,
  retryOnUnauthorized = true,
): Promise<DownloadReportFile> {
  const response = await fetch(url, {
    method: "GET",
    credentials: "same-origin",
    headers: {
      Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
    signal,
  });

  if (response.status === 401 && retryOnUnauthorized) {
    const refreshed = await refreshAuthSession(signal);

    if (refreshed) {
      return requestFile(
        url,
        fallbackMessage,
        fallbackFileName,
        signal,
        false,
      );
    }
  }

  if (!response.ok) {
    const rawText = (await response.text()).trim();
    let payload: unknown = rawText;

    if (rawText) {
      try {
        payload = JSON.parse(rawText) as unknown;
      } catch {
        payload = rawText;
      }
    }

    if (response.status === 401) {
      throw new Error("Сессия истекла. Войдите снова.");
    }

    throw new Error(extractApiErrorMessage(payload, fallbackMessage));
  }

  const blob = await response.blob();

  if (!blob.size) {
    throw new Error("Сервис вернул пустой файл отчёта.");
  }

  return {
    blob,
    fileName:
      extractFileName(response.headers.get("content-disposition")) ??
      fallbackFileName,
  };
}

function extractFileName(contentDisposition: string | null) {
  if (!contentDisposition) {
    return null;
  }

  const encodedMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim());
    } catch {
      return encodedMatch[1].trim();
    }
  }

  const match = contentDisposition.match(/filename="?([^";]+)"?/i);
  return match?.[1]?.trim() || null;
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

export async function downloadWbReportFile(
  reportCode: WbReportCode,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
) {
  if (!isWbBackendXlsxReportCode(reportCode)) {
    throw new Error("Этот отчёт выгружается через табличный JSON-экспорт.");
  }

  const report = WB_REPORTS_BY_CODE[reportCode];
  return requestFile(
    `/api/reportsWb/${report.routeSegment}/Download?dateFrom=${encodeURIComponent(startDate)}&dateTo=${encodeURIComponent(endDate)}`,
    `Не удалось подготовить отчёт «${report.label}».`,
    `wb_stock_history_${startDate}.xlsx`,
    signal,
  );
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
  sellerWarehouses: (startDate, endDate, options) =>
    fetchWbReportData(
      "sellerWarehouses",
      startDate,
      endDate,
      options?.signal,
    ),
  wbStockHistoryOnDate: () => {
    throw new Error("Отчёт Остатки WB На Дату выгружается готовым Excel-файлом.");
  },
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
