import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";

type BackendPayload = {
  payload: unknown;
  rawText: string;
};

type BackendResult = BackendPayload & {
  ok: boolean;
  status: number;
  statusText: string;
  url: string;
};

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIMEOUT_PATTERN = /timeout|time.?out|Превышено время ожидания/i;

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

function getMonthlyRanges(dateFrom: string, dateTo: string) {
  const start = parseDateOnly(dateFrom);
  const end = parseDateOnly(dateTo);

  if (!start || !end || start > end) {
    return [];
  }

  const ranges: Array<{ dateFrom: string; dateTo: string }> = [];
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

function unwrapEntries(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (!payload || typeof payload !== "object") {
    return null;
  }

  const record = payload as Record<string, unknown>;

  if (typeof record.dateFrom === "string" || typeof record.DateFrom === "string") {
    return [payload];
  }

  for (const key of [
    "data",
    "Data",
    "result",
    "Result",
    "payload",
    "Payload",
    "items",
    "Items",
  ]) {
    const nested = unwrapEntries(record[key]);

    if (nested) {
      return nested;
    }
  }

  return null;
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

  if (result.payload && typeof result.payload === "object") {
    const payload = result.payload as Record<string, unknown>;
    const message = payload.message ?? payload.error ?? payload.title;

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

function buildIncomeStatementUrl(dateFrom: string, dateTo: string) {
  const url = new URL(
    "/finapi/IncomeStatement/GetDate",
    getReportBackendBaseUrl(),
  );

  url.searchParams.set("dateFrom", dateFrom);
  url.searchParams.set("dateTo", dateTo);

  return url;
}

async function fetchIncomeStatement(
  token: string,
  dateFrom: string,
  dateTo: string,
): Promise<BackendResult> {
  const url = buildIncomeStatementUrl(dateFrom, dateTo);
  const response = await fetch(url, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      dateFrom,
      dateTo,
      "Content-Type": "application/json",
    },
  });
  const backendPayload = await readBackendPayload(response);

  return {
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
    url: url.toString(),
    ...backendPayload,
  };
}

function buildErrorResponse(result: BackendResult) {
  console.error("API incomeStatement GetDate backend error:", {
    status: result.status,
    statusText: result.statusText,
    url: result.url,
    details: result.rawText,
  });

  return NextResponse.json(
    {
      error: "Не удалось получить данные по ОПиУ",
      details: result.payload ?? result.rawText,
      backendStatus: result.status,
    },
    { status: result.status },
  );
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ date: string[] }> },
) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const resolvedParams = await params;
    const [dateFrom, dateTo] = resolvedParams.date;

    if (!dateFrom || !dateTo) {
      return NextResponse.json({ error: "Даты не указаны" }, { status: 400 });
    }

    const primaryResult = await fetchIncomeStatement(token, dateFrom, dateTo);

    if (primaryResult.ok) {
      return NextResponse.json(primaryResult.payload);
    }

    const ranges = getMonthlyRanges(dateFrom, dateTo);

    if (ranges.length > 1 && isTimeoutResult(primaryResult)) {
      const entries: unknown[] = [];

      for (const range of ranges) {
        const rangeResult = await fetchIncomeStatement(
          token,
          range.dateFrom,
          range.dateTo,
        );

        if (!rangeResult.ok) {
          return buildErrorResponse(rangeResult);
        }

        const rangeEntries = unwrapEntries(rangeResult.payload);

        if (rangeEntries) {
          entries.push(...rangeEntries);
        }
      }

      return NextResponse.json(entries);
    }

    return buildErrorResponse(primaryResult);
  } catch (error) {
    console.error("API incomeStatement GetDate error:", error);

    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
