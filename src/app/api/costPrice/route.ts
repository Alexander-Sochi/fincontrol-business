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
} from "./shared";

export const dynamic = "force-dynamic";

const COST_PRICE_BASE_PATH = "/finapi/CostPriceWB";

async function proxyJsonMutation(
  request: NextRequest,
  method: "PUT" | "POST" | "DELETE",
  endpoint: string,
  fallbackMessage: string,
) {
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
    return buildBadRequestResponse("Не удалось прочитать отправленные данные.");
  }

  if (method === "DELETE") {
    if (!Array.isArray(body) || body.length === 0) {
      return buildBadRequestResponse("Выберите позиции для удаления.");
    }
  }

  try {
    const response = await fetch(`${backendBaseUrl}${COST_PRICE_BASE_PATH}/${endpoint}`, {
      method,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: authorizationHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const backendPayload = await readBackendPayload(response);
    const normalizedPayload = unwrapNestedJsonPayload(backendPayload.payload);

    if (backendPayload.parseError) {
      return NextResponse.json(
        { message: "Не удалось обработать ответ сервиса. Попробуйте позже." },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return buildProxyErrorResponse(
        response.status,
        normalizedPayload,
        fallbackMessage,
      );
    }

    if (method === "DELETE") {
      return new NextResponse(null, { status: 204 });
    }

    return NextResponse.json(normalizedPayload ?? { success: true });
  } catch {
    return NextResponse.json(
      { message: "Не удалось выполнить действие. Попробуйте позже." },
      { status: 502 },
    );
  }
}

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
    const response = await fetch(`${backendBaseUrl}${COST_PRICE_BASE_PATH}/Get`, {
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
        { message: "Не удалось загрузить себестоимость. Попробуйте позже." },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return buildProxyErrorResponse(
        response.status,
        normalizedPayload,
        "Не удалось загрузить себестоимость.",
      );
    }

    return NextResponse.json(normalizedPayload ?? []);
  } catch {
    return NextResponse.json(
      { message: "Не удалось загрузить себестоимость. Попробуйте позже." },
      { status: 502 },
    );
  }
}

export async function PUT(request: NextRequest) {
  return proxyJsonMutation(
    request,
    "PUT",
    "Put",
    "Не удалось сохранить изменения по себестоимости.",
  );
}

export async function POST(request: NextRequest) {
  return proxyJsonMutation(
    request,
    "POST",
    "Post",
    "Не удалось создать записи по себестоимости.",
  );
}

export async function DELETE(request: NextRequest) {
  return proxyJsonMutation(
    request,
    "DELETE",
    "Delete",
    "Не удалось удалить выбранные позиции.",
  );
}
