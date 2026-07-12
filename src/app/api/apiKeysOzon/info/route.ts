import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  getBackendErrorMessage,
  getBackendErrorStatus,
  readBackendPayload,
} from "@/lib/apiRouteResponse";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { buildFinancialApiUrl } from "@/lib/financialApi";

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
      return NextResponse.json(
        {
          error: getBackendErrorMessage(
            payload,
            "Не удалось проверить доступ Ozon.",
          ),
        },
        { status: getBackendErrorStatus(response) },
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
