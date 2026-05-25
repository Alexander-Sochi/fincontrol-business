import {
  ABCReportResult,
  StrictFiltersABC,
  ABCReportType,
} from "@/types/types";
import { subMonths, endOfMonth, startOfMonth, format } from "date-fns";

const isAbortError = (error: unknown) =>
  error instanceof Error && error.name === "AbortError";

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
        ...(filters.companyId ? { CompanyId: filters.companyId } : {}),
        dateFrom,
        dateTo,
        accept: "*/*",
      },
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[fetchABCWithDate] Error response:", text);
      throw new Error(`Ошибка загрузки ABC: ${res.status}`);
    }

    return res.json();
  } catch (error) {
    if (!signal?.aborted && !isAbortError(error)) {
      console.error("[fetchABCWithDate] Fetch error:", error);
    }
    throw error;
  }
};
