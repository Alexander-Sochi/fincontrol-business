import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import type { ABCReportType } from "@/types/types";

const ERRORS = {
  missingDates: "Выберите период для отчета.",
  notAuthorized:
    "\u041d\u0435 \u0430\u0432\u0442\u043e\u0440\u0438\u0437\u043e\u0432\u0430\u043d",
  abcData:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u043b\u0443\u0447\u0438\u0442\u044c \u0434\u0430\u043d\u043d\u044b\u0435 ABC",
  backendUrl: "Сервис отчета временно недоступен.",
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

const NO_DATA_MARKERS = [
  "записей за период не найдено",
  "за выбранный период нет данных",
  "за указанный период нет данных",
  "данные за период не найдены",
  "no records found",
  "no data for the period",
];

const collectText = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(collectText).join(" ");
  if (typeof value === "object" && value !== null) {
    return Object.values(value).map(collectText).join(" ");
  }
  return "";
};

const isNoDataResult = (result: BackendResult) => {
  const message = collectText(result.payload ?? result.rawText).toLowerCase();
  return NO_DATA_MARKERS.some((marker) => message.includes(marker));
};

async function readBackendPayload(response: Response): Promise<BackendPayload> {
  // Backend errors may come as JSON or as plain text, so keep both forms.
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

const buildBackendUrl = (reportType: ABCReportType, req: Request) => {
  const { searchParams } = new URL(req.url);
  const backendUrl = new URL(
    `/finapi/ABC/${reportType}`,
    getReportBackendBaseUrl(),
  );

  // Dates are sent below as headers because this backend endpoint expects them
  // outside of the query string; query params only toggle report options.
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
  const backendUrl = buildBackendUrl(reportType, req);

  const response = await fetch(backendUrl, {
    method: "GET",
    cache: "no-store",
    headers,
  });
  const backendPayload = await readBackendPayload(response);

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

export async function proxyABCReport(req: Request, reportType: ABCReportType) {
  try {
    // Some clients/proxies lowercase custom headers, so accept both spellings.
    const dateFrom =
      getRequiredHeader(req.headers, "dateFrom") ||
      getRequiredHeader(req.headers, "datefrom");
    const dateTo =
      getRequiredHeader(req.headers, "dateTo") ||
      getRequiredHeader(req.headers, "dateto");

    if (!dateFrom || !dateTo) {
      console.error("[API ABC] Missing dates:", { dateFrom, dateTo });
      return NextResponse.json({ error: ERRORS.missingDates }, { status: 400 });
    }

    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: ERRORS.notAuthorized },
        { status: 401 },
      );
    }

    const backendHeaders: HeadersInit = {
      dateFrom,
      dateTo,
      accept: "*/*",
      Authorization: `Bearer ${token}`,
    };

    const result = await fetchABCBackend(
      reportType,
      req,
      dateFrom,
      dateTo,
      backendHeaders,
    );

    if (result.ok) {
      return NextResponse.json(result.payload);
    }

    if (isNoDataResult(result)) {
      return NextResponse.json({ items: [], totals: null });
    }

    return buildABCErrorResponse(reportType, result, dateFrom, dateTo);
  } catch (error) {
    console.error(`[API ABC ${reportType}] Server error:`, error);
    return NextResponse.json({ error: ERRORS.server }, { status: 500 });
  }
}
