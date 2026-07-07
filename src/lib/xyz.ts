import { addDays, addMonths, differenceInCalendarDays, parseISO } from "date-fns";

import type {
  XyzCategory,
  XyzCategoryFilter,
  XyzInterval,
  XyzReportParams,
  XyzReportResponse,
  XyzRow,
} from "@/types/xyz";

const CATEGORIES: XyzCategory[] = ["X", "Y", "Z"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const numberOrZero = (value: unknown) => {
  const result = typeof value === "string" ? Number(value.replace(",", ".")) : value;
  return typeof result === "number" && Number.isFinite(result) ? result : 0;
};

const stringOrEmpty = (value: unknown) =>
  typeof value === "string" ? value : value == null ? "" : String(value);

const normalizeCategory = (value: unknown): XyzCategory => {
  const category = stringOrEmpty(value).toUpperCase() as XyzCategory;
  return CATEGORIES.includes(category) ? category : "Z";
};

export function normalizeXyzResponse(payload: unknown): XyzReportResponse {
  const source = isRecord(payload) ? payload : {};
  const thresholds = isRecord(source.thresholds) ? source.thresholds : {};
  const totals = isRecord(source.totals) ? source.totals : {};
  const rawRows = Array.isArray(source.rows) ? source.rows : [];

  const rows: XyzRow[] = rawRows.filter(isRecord).map((row) => {
    const key = isRecord(row.key) ? row.key : {};
    const buckets = Array.isArray(row.buckets) ? row.buckets : [];
    const rawCv = row.coefficientOfVariation;

    return {
      key: {
        barcode: stringOrEmpty(key.barcode),
        subjectName: stringOrEmpty(key.subjectName),
        saName: stringOrEmpty(key.saName),
        tsName: stringOrEmpty(key.tsName),
      },
      totalSales: numberOrZero(row.totalSales),
      totalReturns: numberOrZero(row.totalReturns),
      averageSales: numberOrZero(row.averageSales),
      standardDeviation: numberOrZero(row.standardDeviation),
      coefficientOfVariation:
        rawCv == null || rawCv === "" ? null : numberOrZero(rawCv),
      category: normalizeCategory(row.category),
      buckets: buckets.filter(isRecord).map((bucket) => ({
        dateFrom: stringOrEmpty(bucket.dateFrom),
        dateTo: stringOrEmpty(bucket.dateTo),
        sales: numberOrZero(bucket.sales),
        returns: numberOrZero(bucket.returns),
      })),
    };
  });

  return {
    dateFrom: stringOrEmpty(source.dateFrom),
    dateTo: stringOrEmpty(source.dateTo),
    interval: stringOrEmpty(source.interval),
    bucketCount: numberOrZero(source.bucketCount),
    thresholds: {
      xMaxPercent: numberOrZero(thresholds.xMaxPercent),
      yMaxPercent: numberOrZero(thresholds.yMaxPercent),
    },
    totals: {
      X: numberOrZero(totals.x ?? totals.X),
      Y: numberOrZero(totals.y ?? totals.Y),
      Z: numberOrZero(totals.z ?? totals.Z),
    },
    rows,
  };
}

const parseDate = (value: string) => {
  const date = parseISO(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export function validateXyzPeriod(
  dateFrom: string,
  dateTo: string,
  interval: XyzInterval,
): string | null {
  const from = parseDate(dateFrom);
  const to = parseDate(dateTo);

  if (!from || !to) return "Укажите дату начала и дату окончания.";
  if (to < from) return "Дата окончания не может быть раньше даты начала.";

  const inclusiveDays = differenceInCalendarDays(to, from) + 1;
  if (interval === "Day" && inclusiveDays < 3) {
    return "Для сравнения по дням выберите период не менее 3 дней.";
  }
  if (interval === "Week" && inclusiveDays < 21) {
    return "Для сравнения по неделям выберите период не менее 21 дня.";
  }
  if (interval === "Month" && to < addDays(addMonths(from, 3), -1)) {
    return "Для сравнения по месяцам выберите период не менее 3 календарных месяцев.";
  }

  return null;
}

export function filterXyzRows(
  rows: XyzRow[],
  category: XyzCategoryFilter,
  search: string,
) {
  const query = search.trim().toLocaleLowerCase("ru-RU");

  return rows.filter((row) => {
    if (category !== "All" && row.category !== category) return false;
    if (!query) return true;

    return [row.key.barcode, row.key.saName, row.key.subjectName].some((value) =>
      value.toLocaleLowerCase("ru-RU").includes(query),
    );
  });
}

export function formatXyzCv(value: number | null) {
  return value == null
    ? "Нет продаж"
    : `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(value)} %`;
}

export class XyzApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "XyzApiError";
  }
}

function findMessage(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    const lines = value.trim().split(/\r?\n/);
    const stackStart = lines.findIndex((line) =>
      /^\s*(at\s|---\s*End of stack trace)/i.test(line),
    );

    return (stackStart >= 0 ? lines.slice(0, stackStart) : lines)
      .join("\n")
      .trim();
  }
  if (!isRecord(value)) return null;

  for (const key of ["message", "error", "detail", "details", "title"]) {
    const result = findMessage(value[key]);
    if (result) return result;
  }
  return null;
}

export async function fetchXyzReport(
  params: XyzReportParams,
  signal?: AbortSignal,
): Promise<XyzReportResponse> {
  const query = new URLSearchParams({
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    interval: params.interval,
  });
  const response = await fetch(`/api/xyz/period?${query.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  const rawText = await response.text();
  let payload: unknown = rawText;

  if (rawText) {
    try {
      payload = JSON.parse(rawText) as unknown;
    } catch {
      // Plain text backend messages are intentionally retained verbatim.
    }
  }

  if (!response.ok) {
    throw new XyzApiError(
      findMessage(payload) ?? `Не удалось сформировать XYZ-отчёт (${response.status}).`,
      response.status,
    );
  }

  return normalizeXyzResponse(payload);
}
