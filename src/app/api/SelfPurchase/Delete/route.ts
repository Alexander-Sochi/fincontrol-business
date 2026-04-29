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

export async function DELETE(request: NextRequest) {
  const authorizationHeader = await resolveAuthorizationHeader();

  if (!authorizationHeader) {
    return buildUnauthorizedResponse();
  }

  const backendBaseUrl = getBackendBaseUrl();

  if (!backendBaseUrl) {
    return buildServiceUnavailableResponse();
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return buildBadRequestResponse("Не удалось прочитать список ID для удаления.");
  }

  if (!Array.isArray(body) || body.length === 0) {
    return buildBadRequestResponse("Передайте массив ID заказов для удаления.");
  }

  const srIds = body
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);

  if (srIds.length === 0) {
    return buildBadRequestResponse("Передайте хотя бы один корректный ID заказа.");
  }

  try {
    const response = await fetch(`${backendBaseUrl}/finapi/SelfPurchase/Delete`, {
      method: "DELETE",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: authorizationHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(srIds),
    });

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
        "Не удалось удалить запись о самовыкупе.",
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { message: "Не удалось удалить запись о самовыкупе." },
      { status: 502 },
    );
  }
}
