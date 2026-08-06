import "server-only";

import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import {
  WB_REPORTS_BY_ROUTE_SEGMENT,
  isWbBackendXlsxReportCode,
  isWbReportRouteSegment,
} from "@/lib/dataMonitoring";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";

type ApiErrorPayload = {
  message?: string;
  error?: string;
  title?: string;
  details?: unknown;
  [key: string]: unknown;
};

type ReadBackendPayloadResult = {
  payload: unknown;
  rawText: string;
  parseError: boolean;
};

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function getBackendBaseUrl() {
  return getReportBackendBaseUrl();
}

function buildUnauthorizedResponse(message = "Сессия истекла. Войдите снова.") {
  return NextResponse.json({ message }, { status: 401 });
}

function buildBadRequestResponse(message: string) {
  return NextResponse.json({ message }, { status: 400 });
}

function isDateOnly(value: string) {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  // Regex checks the shape; Date catches impossible calendar values.
  const parsedDate = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().startsWith(value)
  );
}

function extractMessage(payload: unknown, fallback: string) {
  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }

  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const apiPayload = payload as ApiErrorPayload;

  if (typeof apiPayload.message === "string" && apiPayload.message.trim()) {
    return apiPayload.message.trim();
  }

  if (typeof apiPayload.error === "string" && apiPayload.error.trim()) {
    return apiPayload.error.trim();
  }

  if (typeof apiPayload.title === "string" && apiPayload.title.trim()) {
    return apiPayload.title.trim();
  }

  return fallback;
}

async function readBackendPayload(
  response: Response,
): Promise<ReadBackendPayloadResult> {
  const rawText = (await response.text()).trim();

  if (!rawText) {
    return {
      payload: null,
      rawText,
      parseError: false,
    };
  }

  const contentType = response.headers.get("content-type") ?? "";
  // Backend sometimes returns JSON with a generic text content-type.
  const looksLikeJson =
    contentType.includes("application/json") ||
    rawText.startsWith("{") ||
    rawText.startsWith("[") ||
    rawText.startsWith('"');

  if (!looksLikeJson) {
    return {
      payload: rawText,
      rawText,
      parseError: false,
    };
  }

  try {
    return {
      payload: JSON.parse(rawText) as unknown,
      rawText,
      parseError: false,
    };
  } catch {
    return {
      payload: null,
      rawText,
      parseError: true,
    };
  }
}

async function resolveAuthorizationHeader() {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    return null;
  }

  return `Bearer ${token}`;
}

function resolveReport(reportSegment: string) {
  if (!isWbReportRouteSegment(reportSegment)) {
    return null;
  }

  return WB_REPORTS_BY_ROUTE_SEGMENT[reportSegment];
}

function buildProxyErrorResponse(
  status: number,
  payload: unknown,
  fallbackMessage: string,
) {
  const message = extractMessage(payload, fallbackMessage);
  const body: Record<string, unknown> = { message };

  // Preserve backend details for the UI, but always expose a predictable message.
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    Object.assign(body, payload);
  } else if (typeof payload === "string" && payload.trim()) {
    body.details = payload.trim();
  }

  return NextResponse.json(body, { status });
}

export async function proxyWbAvailablePeriod(reportSegment: string) {
  const report = resolveReport(reportSegment);

  if (!report) {
    return NextResponse.json(
      { message: "Не удалось открыть отчет." },
      { status: 404 },
    );
  }

  const authorizationHeader = await resolveAuthorizationHeader();

  if (!authorizationHeader) {
    return buildUnauthorizedResponse();
  }

  const backendBaseUrl = getBackendBaseUrl();

  if (!backendBaseUrl) {
    return NextResponse.json(
      { message: "Сервис временно недоступен." },
      { status: 500 },
    );
  }

  try {
    const response = await fetch(
      `${backendBaseUrl}/finapi/${report.routeSegment}/AvailablePeriod`,
      {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          Authorization: authorizationHeader,
          "Content-Type": "application/json",
        },
      },
    );

    const backendPayload = await readBackendPayload(response);

    if (backendPayload.parseError) {
      return NextResponse.json(
        {
          message:
            "Не удалось загрузить доступные даты. Попробуйте позже.",
        },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return buildProxyErrorResponse(
        response.status,
        backendPayload.payload,
        `Не удалось загрузить даты для отчета «${report.label}».`,
      );
    }

    return NextResponse.json(backendPayload.payload ?? {});
  } catch {
    return NextResponse.json(
      {
        message: "Не удалось загрузить даты. Попробуйте позже.",
      },
      { status: 502 },
    );
  }
}

export async function proxyWbGetDate(
  request: NextRequest,
  reportSegment: string,
) {
  const report = resolveReport(reportSegment);

  if (!report) {
    return NextResponse.json(
      { message: "Не удалось открыть отчет." },
      { status: 404 },
    );
  }

  const authorizationHeader = await resolveAuthorizationHeader();

  if (!authorizationHeader) {
    return buildUnauthorizedResponse();
  }

  const backendBaseUrl = getBackendBaseUrl();

  if (!backendBaseUrl) {
    return NextResponse.json(
      { message: "Сервис временно недоступен." },
      { status: 500 },
    );
  }

  const dateFrom = request.nextUrl.searchParams.get("dateFrom")?.trim() ?? "";
  const dateTo = request.nextUrl.searchParams.get("dateTo")?.trim() ?? "";

  if (!dateFrom || !dateTo) {
    return buildBadRequestResponse(
      "Выберите дату начала и дату окончания периода.",
    );
  }

  if (!isDateOnly(dateFrom) || !isDateOnly(dateTo)) {
    return buildBadRequestResponse(
      "Даты должны быть переданы в формате YYYY-MM-DD.",
    );
  }

  if (dateFrom > dateTo) {
    return buildBadRequestResponse(
      "Дата начала периода не может быть позже даты окончания.",
    );
  }

  try {
    const response = await fetch(
      `${backendBaseUrl}/finapi/${report.routeSegment}/GetDate`,
      {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "*/*",
          Authorization: authorizationHeader,
          dateFrom,
          dateTo,
        },
      },
    );

    const backendPayload = await readBackendPayload(response);

    if (backendPayload.parseError) {
      return NextResponse.json(
        {
          message: "Не удалось подготовить файл. Попробуйте позже.",
        },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return buildProxyErrorResponse(
        response.status,
        backendPayload.payload,
        `Не удалось подготовить отчет «${report.label}».`,
      );
    }

    if (!backendPayload.rawText) {
      return NextResponse.json(
        { message: "За выбранный период нет данных для выгрузки." },
        { status: 404 },
      );
    }

    if (
      Array.isArray(backendPayload.payload) &&
      backendPayload.payload.length === 0
    ) {
      return NextResponse.json(
        { message: "За выбранный период нет данных для выгрузки." },
        { status: 404 },
      );
    }

    return NextResponse.json(backendPayload.payload);
  } catch {
    return NextResponse.json(
      {
        message: "Не удалось подготовить файл. Попробуйте позже.",
      },
      { status: 502 },
    );
  }
}

export async function proxyWbDownload(
  request: NextRequest,
  reportSegment: string,
) {
  const report = resolveReport(reportSegment);

  if (!report || !isWbBackendXlsxReportCode(report.code)) {
    return NextResponse.json(
      { message: "Не удалось открыть отчёт." },
      { status: 404 },
    );
  }

  const authorizationHeader = await resolveAuthorizationHeader();

  if (!authorizationHeader) {
    return buildUnauthorizedResponse();
  }

  const backendBaseUrl = getBackendBaseUrl();

  if (!backendBaseUrl) {
    return NextResponse.json(
      { message: "Сервис временно недоступен." },
      { status: 500 },
    );
  }

  const dateFrom = request.nextUrl.searchParams.get("dateFrom")?.trim() ?? "";
  const dateTo = request.nextUrl.searchParams.get("dateTo")?.trim() ?? "";
  const stockType = request.nextUrl.searchParams.get("stockType")?.trim();

  if (!dateFrom || !dateTo) {
    return buildBadRequestResponse("Выберите дату отчёта.");
  }

  if (!isDateOnly(dateFrom) || !isDateOnly(dateTo)) {
    return buildBadRequestResponse(
      "Дата должна быть передана в формате YYYY-MM-DD.",
    );
  }

  if (dateFrom !== dateTo) {
    return buildBadRequestResponse(
      "Для отчёта остатков WB на дату выберите один день.",
    );
  }

  try {
    const backendUrl = new URL(
      `${backendBaseUrl}/finapi/${report.routeSegment}/GetDate`,
    );
    if (stockType) {
      backendUrl.searchParams.set("stockType", stockType);
    }

    const response = await fetch(backendUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        Authorization: authorizationHeader,
        dateFrom,
        dateTo,
      },
    });

    if (!response.ok) {
      const backendPayload = await readBackendPayload(response);

      if (backendPayload.parseError) {
        return NextResponse.json(
          {
            message: "Не удалось подготовить файл. Попробуйте позже.",
          },
          { status: 502 },
        );
      }

      return buildProxyErrorResponse(
        response.status,
        backendPayload.payload,
        `Не удалось подготовить отчёт «${report.label}».`,
      );
    }

    const file = await response.arrayBuffer();
    if (!file.byteLength) {
      return NextResponse.json(
        { message: "Сервис вернул пустой файл отчёта." },
        { status: 502 },
      );
    }

    const headers = new Headers();
    headers.set(
      "Content-Type",
      response.headers.get("content-type") ??
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    headers.set("Cache-Control", "no-store");

    const contentDisposition = response.headers.get("content-disposition");
    if (contentDisposition) {
      headers.set("Content-Disposition", contentDisposition);
    }

    return new NextResponse(file, { status: 200, headers });
  } catch {
    return NextResponse.json(
      {
        message: "Не удалось подготовить файл. Попробуйте позже.",
      },
      { status: 502 },
    );
  }
}
