export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import {
  buildProxyErrorResponse,
  buildServiceUnavailableResponse,
  buildUnauthorizedResponse,
  getBackendBaseUrl,
  readBackendPayload,
  resolveAuthorizationHeader,
} from "@/app/api/costPrice/shared";

export async function POST(request: Request) {
  const authorizationHeader = await resolveAuthorizationHeader();

  if (!authorizationHeader) {
    return buildUnauthorizedResponse();
  }

  const backendBaseUrl = getBackendBaseUrl();

  if (!backendBaseUrl) {
    return buildServiceUnavailableResponse();
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { message: "Выберите Excel-файл для загрузки." },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(`${backendBaseUrl}/finapi/SelfPurchase/ImportExcel`, {
      method: "POST",
      headers: {
        Authorization: authorizationHeader,
      },
      body: formData,
    });

    const backendPayload = await readBackendPayload(response);

    if (backendPayload.parseError) {
      return NextResponse.json(
        { message: "Не удалось обработать файл. Попробуйте другой Excel." },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return buildProxyErrorResponse(
        response.status,
        backendPayload.payload,
        "Не удалось загрузить Excel с самовыкупами.",
      );
    }

    return NextResponse.json(backendPayload.payload ?? { success: true });
  } catch {
    return NextResponse.json(
      { message: "Не удалось загрузить Excel с самовыкупами." },
      { status: 502 },
    );
  }
}
