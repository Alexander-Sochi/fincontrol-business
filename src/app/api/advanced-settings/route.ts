import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

type ApiErrorPayload = {
  message?: string;
  error?: string;
  title?: string;
  [key: string]: unknown;
};

type AdvancedSettingsRequest = {
  reportStartDate?: string | null;
  timeZone?: string | null;
};

function getHeader(headers: Headers, name: string) {
  return headers.get(name) ?? headers.get(name.toLowerCase());
}

function normalizeAuthorizationHeader(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const normalizedValue = value.trim();

  if (!normalizedValue) {
    return null;
  }

  return normalizedValue.startsWith("Bearer ")
    ? normalizedValue
    : `Bearer ${normalizedValue}`;
}

function getBackendUrl() {
  const url = process.env.URL_BACK?.trim();

  if (!url) {
    return null;
  }

  return url.endsWith("/") ? url.slice(0, -1) : url;
}

async function readPayload(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      return (await response.json()) as ApiErrorPayload | Record<string, unknown>;
    } catch {
      return null;
    }
  }

  try {
    const text = await response.text();
    const normalizedText = text.trim();

    if (!normalizedText) {
      return null;
    }

    if (
      normalizedText.startsWith("{") ||
      normalizedText.startsWith("[") ||
      normalizedText.startsWith('"')
    ) {
      try {
        return JSON.parse(normalizedText) as
          | ApiErrorPayload
          | Record<string, unknown>
          | string
          | unknown[];
      } catch {
        return normalizedText;
      }
    }

    return normalizedText;
  } catch {
    return null;
  }
}

function extractMessage(payload: unknown, fallback: string) {
  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }

  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const candidate = payload as ApiErrorPayload;

  return candidate.message || candidate.error || candidate.title || fallback;
}

function isIsoDateTime(value: string) {
  if (!value) {
    return false;
  }

  const parsedDate = new Date(value);
  return !Number.isNaN(parsedDate.getTime());
}

async function resolveAuthorizationHeader(request: NextRequest) {
  const incomingAuthorization =
    getHeader(request.headers, "Authorization")?.trim() || null;
  const cookieToken = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  return normalizeAuthorizationHeader(incomingAuthorization || cookieToken);
}

export async function GET(request: NextRequest) {
  const authorizationHeader = await resolveAuthorizationHeader(request);

  if (!authorizationHeader) {
    return NextResponse.json(
      { message: "Не удалось определить токен авторизации." },
      { status: 401 },
    );
  }

  const backendUrl = getBackendUrl();

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Не настроен адрес FinancialService." },
      { status: 500 },
    );
  }

  try {
    const response = await fetch(`${backendUrl}/finapi/AdvancedSettings/Get`, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "*/*",
        Authorization: authorizationHeader,
      },
    });

    const payload = await readPayload(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          ...(payload && typeof payload === "object" ? payload : {}),
          message: extractMessage(
            payload,
            "Не удалось получить расширенные настройки.",
          ),
        },
        { status: response.status },
      );
    }

    if (payload && typeof payload === "object") {
      return NextResponse.json(payload, { status: response.status });
    }

    if (typeof payload === "string") {
      return NextResponse.json(
        {
          reportStartDate: payload,
          timeZone: null,
        },
        { status: response.status || 200 },
      );
    }

    return NextResponse.json(
      { reportStartDate: null, timeZone: null },
      { status: response.status || 200 },
    );
  } catch {
    return NextResponse.json(
      { message: "FinancialService не смог получить расширенные настройки." },
      { status: 502 },
    );
  }
}

export async function POST(request: NextRequest) {
  const authorizationHeader = await resolveAuthorizationHeader(request);

  if (!authorizationHeader) {
    return NextResponse.json(
      { message: "Не удалось определить токен авторизации." },
      { status: 401 },
    );
  }

  const backendUrl = getBackendUrl();

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Не настроен адрес FinancialService." },
      { status: 500 },
    );
  }

  let body: AdvancedSettingsRequest;

  try {
    body = (await request.json()) as AdvancedSettingsRequest;
  } catch {
    return NextResponse.json(
      { message: "Некорректное тело запроса." },
      { status: 400 },
    );
  }

  const reportStartDate = body.reportStartDate?.trim() ?? "";
  const timeZone = body.timeZone?.trim() ?? "";

  if (!reportStartDate) {
    return NextResponse.json(
      { message: "Выберите дату начала загрузки отчётов." },
      { status: 400 },
    );
  }

  if (!isIsoDateTime(reportStartDate)) {
    return NextResponse.json(
      { message: "Дата должна быть передана в ISO-формате." },
      { status: 400 },
    );
  }

  if (!timeZone) {
    return NextResponse.json(
      { message: "Не указана временная зона." },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(`${backendUrl}/finapi/AdvancedSettings/Post`, {
      method: "POST",
      cache: "no-store",
      headers: {
        Accept: "*/*",
        Authorization: authorizationHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reportStartDate,
        timeZone,
      }),
    });

    const payload = await readPayload(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          ...(payload && typeof payload === "object" ? payload : {}),
          message: extractMessage(
            payload,
            "Не удалось сохранить расширенные настройки.",
          ),
        },
        { status: response.status },
      );
    }

    if (payload && typeof payload === "object") {
      return NextResponse.json(payload, { status: response.status });
    }

    if (typeof payload === "string") {
      return NextResponse.json(
        { reportStartDate: payload, timeZone },
        { status: response.status || 200 },
      );
    }

    return NextResponse.json(
      { reportStartDate, timeZone },
      { status: response.status || 200 },
    );
  } catch {
    return NextResponse.json(
      { message: "FinancialService не смог сохранить расширенные настройки." },
      { status: 502 },
    );
  }
}
