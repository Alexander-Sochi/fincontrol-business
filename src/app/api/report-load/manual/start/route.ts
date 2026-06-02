import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

type ApiErrorPayload = {
  message?: string;
  error?: string;
  title?: string;
  [key: string]: unknown;
};

type StartReportLoadRequest = {
  dateFrom?: string;
  dateTo?: string;
};

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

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

function isDateOnly(value: string) {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function buildCandidateUrls(backendUrl: string) {
  return [`${backendUrl}/finapi/ReportLoad/Start`];
}

async function readPayload(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      return (await response.json()) as
        | ApiErrorPayload
        | Record<string, unknown>;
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

export async function POST(request: NextRequest) {
  const incomingAuthorization =
    getHeader(request.headers, "Authorization")?.trim() || null;
  const cookieToken = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
  const authorizationHeader = normalizeAuthorizationHeader(
    incomingAuthorization || cookieToken,
  );

  if (!authorizationHeader) {
    return NextResponse.json(
      { message: "Сессия истекла. Войдите снова." },
      { status: 401 },
    );
  }

  const backendUrl = getBackendUrl();

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Сервис загрузки отчетов временно недоступен." },
      { status: 500 },
    );
  }

  let body: StartReportLoadRequest;

  try {
    body = (await request.json()) as StartReportLoadRequest;
  } catch {
    return NextResponse.json(
      { message: "Некорректное тело запроса." },
      { status: 400 },
    );
  }

  const dateFrom = body.dateFrom?.trim() ?? "";
  const dateTo = body.dateTo?.trim() ?? "";

  if (!dateFrom || !dateTo) {
    return NextResponse.json(
      { message: "Выберите дату начала и дату окончания периода." },
      { status: 400 },
    );
  }

  if (!isDateOnly(dateFrom) || !isDateOnly(dateTo)) {
    return NextResponse.json(
      { message: "Даты должны быть переданы в формате yyyy-MM-dd." },
      { status: 400 },
    );
  }

  if (dateFrom > dateTo) {
    return NextResponse.json(
      { message: "Дата начала периода не может быть позже даты окончания." },
      { status: 400 },
    );
  }

  const requestBody = { dateFrom, dateTo };

  let lastNotFoundResponse: Response | null = null;

  try {
    for (const candidateUrl of buildCandidateUrls(backendUrl)) {
      const response = await fetch(candidateUrl, {
        method: "POST",
        cache: "no-store",
        headers: {
          Accept: "text/plain",
          Authorization: authorizationHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (response.status === 404 || response.status === 405) {
        lastNotFoundResponse = response;
        continue;
      }

      const payload = await readPayload(response);

      if (!response.ok) {
        return NextResponse.json(
          {
            ...(payload && typeof payload === "object" ? payload : {}),
            message: extractMessage(
              payload,
              "Не удалось запустить загрузку отчётов.",
            ),
          },
          { status: response.status },
        );
      }

      if (typeof payload === "string") {
        return NextResponse.json(
          { jobId: payload },
          { status: response.status },
        );
      }

      if (payload && typeof payload === "object") {
        return NextResponse.json(payload, { status: response.status });
      }

      return NextResponse.json(
        { message: "Не удалось запустить загрузку отчетов." },
        { status: 502 },
      );
    }

    const fallbackStatus = lastNotFoundResponse?.status ?? 502;

    return NextResponse.json(
      { message: "Не удалось запустить загрузку отчетов." },
      { status: fallbackStatus === 404 ? 502 : fallbackStatus },
    );
  } catch {
    return NextResponse.json(
      { message: "Не удалось обратиться к загрузке отчетов WB." },
      { status: 502 },
    );
  }
}
