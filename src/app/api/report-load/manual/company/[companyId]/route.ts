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

function buildCandidateUrls(backendUrl: string, companyId: string) {
  const encodedCompanyId = encodeURIComponent(companyId);

  return [`${backendUrl}/finapi/ReportLoad/CompanyStatus/${encodedCompanyId}`];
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ companyId: string }> },
) {
  const { companyId } = await params;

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

  if (!companyId?.trim()) {
    return NextResponse.json(
      { message: "Не указан идентификатор компании." },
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
    for (const candidateUrl of buildCandidateUrls(backendUrl, companyId)) {
      const response = await fetch(candidateUrl, {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "text/plain",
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
              "Не удалось получить текущий статус загрузки отчётов.",
            ),
          },
          { status: response.status },
        );
      }

      if (typeof payload === "string") {
        return NextResponse.json(
          { companyId, status: payload },
          { status: response.status },
        );
      }

      if (payload && typeof payload === "object") {
        return NextResponse.json(payload, { status: response.status });
      }

      return NextResponse.json(
        { message: "FinancialService не вернул текущий статус загрузки." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      { message: "Текущий статус загрузки для компании не найден." },
      { status: lastNotFoundResponse?.status ?? 404 },
    );
  } catch {
    return NextResponse.json(
      { message: "FinancialService не смог получить текущий статус загрузки WB." },
      { status: 502 },
    );
  }
}
