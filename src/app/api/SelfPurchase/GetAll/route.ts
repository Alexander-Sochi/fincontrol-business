import { NextResponse } from "next/server";

import {
  buildProxyErrorResponse,
  buildServiceUnavailableResponse,
  buildUnauthorizedResponse,
  getBackendBaseUrl,
  readBackendPayload,
  resolveAuthorizationHeader,
  unwrapNestedJsonPayload,
} from "@/app/api/costPrice/shared";

export const dynamic = "force-dynamic";

export async function GET() {
  const authorizationHeader = await resolveAuthorizationHeader();

  if (!authorizationHeader) {
    return buildUnauthorizedResponse();
  }

  const backendBaseUrl = getBackendBaseUrl();

  if (!backendBaseUrl) {
    return buildServiceUnavailableResponse();
  }

  try {
    const response = await fetch(`${backendBaseUrl}/finapi/SelfPurchase/Get`, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: authorizationHeader,
      },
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
        "Не удалось загрузить список самовыкупов.",
      );
    }

    return NextResponse.json(Array.isArray(normalizedPayload) ? normalizedPayload : []);
  } catch {
    return NextResponse.json(
      { message: "Не удалось загрузить список самовыкупов." },
      { status: 502 },
    );
  }
}
