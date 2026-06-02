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

function buildCandidateUrls(
  backendUrl: string,
  companyId: string,
  take: string,
) {
  const encodedCompanyId = encodeURIComponent(companyId);
  const encodedTake = encodeURIComponent(take);

  return [
    `${backendUrl}/finapi/ReportLoad/CompanyHistory/${encodedCompanyId}?take=${encodedTake}`,
  ];
}

async function readPayload(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      return (await response.json()) as
        | ApiErrorPayload
        | Record<string, unknown>
        | unknown[];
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

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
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
      { message: "Сессия истекла. Войдите снова." },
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
      { message: "Сервис загрузки отчетов временно недоступен." },
      { status: 500 },
    );
  }

  const rawTake = request.nextUrl.searchParams.get("take")?.trim() ?? "";
  const parsedTake = Number(rawTake);
  const take =
    rawTake && Number.isFinite(parsedTake) && parsedTake > 0
      ? String(Math.round(parsedTake))
      : "20";

  let lastNotFoundResponse: Response | null = null;

  try {
    for (const candidateUrl of buildCandidateUrls(
      backendUrl,
      companyId,
      take,
    )) {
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
            ...(payload &&
            typeof payload === "object" &&
            !Array.isArray(payload)
              ? payload
              : {}),
            message: extractMessage(
              payload,
              "Не удалось получить историю загрузок отчётов.",
            ),
          },
          { status: response.status },
        );
      }

      if (Array.isArray(payload)) {
        return NextResponse.json(payload, { status: response.status });
      }

      return NextResponse.json(
        { message: "Не удалось загрузить историю отчетов." },
        { status: lastNotFoundResponse?.status ?? 502 },
      );
    }

    return NextResponse.json(
      { message: "История загрузок для компании не найдена." },
      { status: lastNotFoundResponse?.status ?? 404 },
    );
  } catch {
    return NextResponse.json(
      { message: "Не удалось загрузить историю отчетов WB." },
      { status: 502 },
    );
  }
}
