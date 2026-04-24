import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

type ApiErrorPayload = {
  message?: string;
  error?: string;
  title?: string;
  [key: string]: unknown;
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

function buildCandidateUrls(backendUrl: string, jobId: string) {
  const encodedJobId = encodeURIComponent(jobId);

  return [
    `${backendUrl}/api/report-load/manual/status/${encodedJobId}`,
    `${backendUrl}/finapi/report-load/manual/status/${encodedJobId}`,
    `${backendUrl}/finapi/ReportLoad/manual/status/${encodedJobId}`,
    `${backendUrl}/finapi/ReportLoad/Status/${encodedJobId}`,
  ];
}

function isGuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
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
    return text.trim() ? text.trim() : null;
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await params;

  const incomingAuthorization =
    getHeader(request.headers, "Authorization")?.trim() || null;
  const cookieToken = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
  const authorizationHeader = normalizeAuthorizationHeader(
    incomingAuthorization || cookieToken,
  );

  if (!authorizationHeader) {
    return NextResponse.json(
      { message: "Не удалось определить токен авторизации." },
      { status: 401 },
    );
  }

  if (!jobId?.trim()) {
    return NextResponse.json(
      { message: "Не указан идентификатор задачи загрузки." },
      { status: 400 },
    );
  }

  if (!isGuid(jobId)) {
    return NextResponse.json(
      { message: "Некорректный идентификатор задачи загрузки." },
      { status: 400 },
    );
  }

  const backendUrl = getBackendUrl();

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Не настроен адрес FinancialService." },
      { status: 500 },
    );
  }

  let lastNotFoundResponse: Response | null = null;

  try {
    for (const candidateUrl of buildCandidateUrls(backendUrl, jobId)) {
      const response = await fetch(candidateUrl, {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "application/json, text/plain;q=0.9, */*;q=0.8",
          Authorization: authorizationHeader,
        },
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
              "Не удалось получить статус загрузки отчётов.",
            ),
          },
          { status: response.status },
        );
      }

      if (typeof payload === "string") {
        return NextResponse.json(
          { jobId, status: payload },
          { status: response.status },
        );
      }

      if (payload && typeof payload === "object") {
        return NextResponse.json(payload, { status: response.status });
      }

      return NextResponse.json(
        { message: "FinancialService не вернул состояние задачи загрузки." },
        { status: 502 },
      );
    }

    const fallbackStatus = lastNotFoundResponse?.status ?? 502;

    return NextResponse.json(
      { message: "Не удалось найти endpoint статуса ручной загрузки отчётов." },
      { status: fallbackStatus === 404 ? 502 : fallbackStatus },
    );
  } catch {
    return NextResponse.json(
      { message: "FinancialService не смог получить статус загрузки WB." },
      { status: 502 },
    );
  }
}
