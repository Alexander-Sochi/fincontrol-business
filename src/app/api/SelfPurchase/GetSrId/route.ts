import { NextRequest, NextResponse } from "next/server";

import {
  buildBadRequestResponse,
  buildProxyErrorResponse,
  buildServiceUnavailableResponse,
  buildUnauthorizedResponse,
  getBackendBaseUrl,
  readBackendPayload,
  resolveAuthorizationHeader,
  unwrapNestedJsonPayload,
} from "@/app/api/costPrice/shared";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const srId = request.nextUrl.searchParams.get("srId")?.trim();

  if (!srId) {
    return buildBadRequestResponse("Укажите ID заказа для поиска.");
  }

  const authorizationHeader = await resolveAuthorizationHeader();

  if (!authorizationHeader) {
    return buildUnauthorizedResponse();
  }

  const backendBaseUrl = getBackendBaseUrl();

  if (!backendBaseUrl) {
    return buildServiceUnavailableResponse();
  }

  try {
    const response = await fetch(
      `${backendBaseUrl}/finapi/SelfPurchase/GetSrId?srId=${encodeURIComponent(srId)}`,
      {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          Authorization: authorizationHeader,
        },
      },
    );

    const backendPayload = await readBackendPayload(response);
    const normalizedPayload = unwrapNestedJsonPayload(backendPayload.payload);

    if (backendPayload.parseError) {
      return NextResponse.json(
        { message: "Не удалось обработать ответ сервиса самовыкупов." },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return buildProxyErrorResponse(
        response.status,
        normalizedPayload,
        "Не удалось найти запись по указанному ID заказа.",
      );
    }

    return NextResponse.json(normalizedPayload ?? null);
  } catch {
    return NextResponse.json(
      { message: "Не удалось найти запись по указанному ID заказа." },
      { status: 502 },
    );
  }
}
