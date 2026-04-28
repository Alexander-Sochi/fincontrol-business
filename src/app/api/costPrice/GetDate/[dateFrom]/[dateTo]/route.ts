import { NextResponse } from "next/server";

import {
  buildBadRequestResponse,
  buildProxyErrorResponse,
  buildServiceUnavailableResponse,
  buildUnauthorizedResponse,
  getBackendBaseUrl,
  readBackendPayload,
  resolveAuthorizationHeader,
  unwrapNestedJsonPayload,
} from "../../../shared";

export const dynamic = "force-dynamic";

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isDateOnly(value: string) {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().startsWith(value)
  );
}

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{ dateFrom: string; dateTo: string }>;
  },
) {
  const authorizationHeader = await resolveAuthorizationHeader();

  if (!authorizationHeader) {
    return buildUnauthorizedResponse();
  }

  const backendBaseUrl = getBackendBaseUrl();

  if (!backendBaseUrl) {
    return buildServiceUnavailableResponse();
  }

  const resolvedParams = await params;
  const dateFrom = decodeURIComponent(resolvedParams.dateFrom ?? "").trim();
  const dateTo = decodeURIComponent(resolvedParams.dateTo ?? "").trim();

  if (!dateFrom || !dateTo) {
    return buildBadRequestResponse("Выберите даты начала и окончания периода.");
  }

  if (!isDateOnly(dateFrom) || !isDateOnly(dateTo)) {
    return buildBadRequestResponse("Дата должна быть в формате ГГГГ-ММ-ДД.");
  }

  if (dateFrom > dateTo) {
    return buildBadRequestResponse(
      "Дата начала не может быть позже даты окончания.",
    );
  }

  try {
    const response = await fetch(`${backendBaseUrl}/finapi/CostPriceWB/GetDate`, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: authorizationHeader,
        "Content-Type": "application/json",
        startDate: dateFrom,
        endDate: dateTo,
      },
    });

    const backendPayload = await readBackendPayload(response);
    const normalizedPayload = unwrapNestedJsonPayload(backendPayload.payload);

    if (backendPayload.parseError) {
      return NextResponse.json(
        {
          message:
            "Не удалось загрузить себестоимость за выбранный период. Попробуйте позже.",
        },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return buildProxyErrorResponse(
        response.status,
        normalizedPayload,
        "Не удалось загрузить себестоимость за выбранный период.",
      );
    }

    return NextResponse.json(normalizedPayload ?? []);
  } catch {
    return NextResponse.json(
      {
        message:
          "Не удалось загрузить себестоимость за выбранный период. Попробуйте позже.",
      },
      { status: 502 },
    );
  }
}
