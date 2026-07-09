import { cookies } from "next/headers";
import { NextResponse } from "next/server";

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

const getRequiredDate = (request: Request, name: "dateFrom" | "dateTo") => {
  const url = new URL(request.url);
  const headerValue =
    request.headers.get(name)?.trim() ??
    request.headers.get(name.toLowerCase())?.trim();

  return headerValue || url.searchParams.get(name)?.trim() || "";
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

function buildAbcOzonUrl(dateFrom: string, dateTo: string) {
  const url = new URL("/finapi/AbcOzon/GetDate", getReportBackendBaseUrl());

  url.searchParams.set("dateFrom", dateFrom);
  url.searchParams.set("dateTo", dateTo);

  return url;
}

async function fetchAbcOzon(
  token: string,
  dateFrom: string,
  dateTo: string,
): Promise<BackendResult> {
  const url = buildAbcOzonUrl(dateFrom, dateTo);
  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      dateFrom,
      dateTo,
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
  console.error("[API ABC Ozon] Backend error:", {
    status: result.status,
    statusText: result.statusText,
    url: result.url,
    details: result.rawText,
  });

  return NextResponse.json(
    {
      error: "Не удалось получить данные ABC Ozon",
      details: result.payload ?? result.rawText,
      backendStatus: result.status,
    },
    { status: result.status },
  );
}

export async function GET(request: Request) {
  try {
    const dateFrom = getRequiredDate(request, "dateFrom");
    const dateTo = getRequiredDate(request, "dateTo");

    if (!dateFrom || !dateTo) {
      return NextResponse.json(
        { error: "Выберите период для отчета." },
        { status: 400 },
      );
    }

    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const result = await fetchAbcOzon(token, dateFrom, dateTo);

    if (result.ok) {
      return NextResponse.json(result.payload);
    }

    return buildErrorResponse(result);
  } catch (error) {
    console.error("[API ABC Ozon] Server error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
