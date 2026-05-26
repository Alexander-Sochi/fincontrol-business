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

type RawABCTotals = Partial<ABCGeneralTotals & ABCBackendGeneralTotals>;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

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
  const loggedHeaders = new Headers(headers);

  console.log(`[API ABC ${reportType}] Fetching from backend:`, {
    url: backendUrl.toString(),
    headers: {
      dateFrom: loggedHeaders.get("dateFrom"),
      dateTo: loggedHeaders.get("dateTo"),
      accept: loggedHeaders.get("accept"),
      Authorization: loggedHeaders.get("Authorization")
        ? "Bearer ****"
        : "missing",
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

    return buildABCErrorResponse(reportType, result, dateFrom, dateTo);
  } catch (error) {
    console.error(`[API ABC ${reportType}] Server error:`, error);
    return NextResponse.json({ error: ERRORS.server }, { status: 500 });
  }
}
