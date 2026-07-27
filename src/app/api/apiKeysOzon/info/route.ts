import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  getBackendErrorMessage,
  getBackendErrorStatus,
  readBackendPayload,
} from "@/lib/apiRouteResponse";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { buildFinancialApiUrl } from "@/lib/financialApi";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function buildProxyErrorPayload(
  payload: unknown,
  message: string,
  statusCode: number,
) {
  if (isRecord(payload)) {
    return {
      ...payload,
      error: message,
      message: typeof payload.message === "string" ? payload.message : message,
      statusCode:
        typeof payload.statusCode === "number" ? payload.statusCode : statusCode,
    };
  }

  return {
    error: message,
    message,
    statusCode,
    details: typeof payload === "string" && payload.trim() ? payload : undefined,
  };
}

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const response = await fetch(buildFinancialApiUrl("/AuthTokensOzon/Info"), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const payload = await readBackendPayload(response);

    if (!response.ok) {
      const status = getBackendErrorStatus(response);
      const message = getBackendErrorMessage(
        payload,
        "Не удалось проверить доступ Ozon.",
      );

      return NextResponse.json(
        buildProxyErrorPayload(payload, message, status),
        { status },
      );
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("GET Ozon key info error:", error);

    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
