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

function buildIncomeStatementOzonUrl(dateFrom: string, dateTo: string) {
  const url = new URL(
    "/finapi/IncomeStatementOzon/GetDate",
    getReportBackendBaseUrl(),
  );

  url.searchParams.set("dateFrom", dateFrom);
  url.searchParams.set("dateTo", dateTo);

  return url;
}

async function fetchOzonIncomeStatement(
  token: string,
  dateFrom: string,
  dateTo: string,
): Promise<BackendResult> {
  const url = buildIncomeStatementOzonUrl(dateFrom, dateTo);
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
  console.error("API Ozon incomeStatement GetDate backend error:", {
    status: result.status,
    statusText: result.statusText,
    url: result.url,
    details: result.rawText,
  });

  return NextResponse.json(
    {
      error: "Не удалось получить данные по ОПиУ Ozon",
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

    const result = await fetchOzonIncomeStatement(token, dateFrom, dateTo);

    if (result.ok) {
      return NextResponse.json(result.payload);
    }

    return buildErrorResponse(result);
  } catch (error) {
    console.error("API Ozon incomeStatement GetDate error:", error);

    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
