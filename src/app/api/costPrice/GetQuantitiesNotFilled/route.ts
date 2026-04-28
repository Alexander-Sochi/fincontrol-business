import { NextResponse } from "next/server";

import {
  buildProxyErrorResponse,
  buildServiceUnavailableResponse,
  buildUnauthorizedResponse,
  getBackendBaseUrl,
  readBackendPayload,
  resolveAuthorizationHeader,
  unwrapNestedJsonPayload,
} from "../shared";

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
    const response = await fetch(
      `${backendBaseUrl}/finapi/CostPriceWB/GetQuantitiesNotFilled`,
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
        {
          message:
            'Не удалось получить данные о незаполненных позициях в разделе "Себестоимость".',
        },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return buildProxyErrorResponse(
        response.status,
        normalizedPayload,
        'Не удалось получить данные о незаполненных позициях в разделе "Себестоимость".',
      );
    }

    return NextResponse.json(normalizedPayload ?? 0);
  } catch {
    return NextResponse.json(
      {
        message:
          'Не удалось получить данные о незаполненных позициях в разделе "Себестоимость".',
      },
      { status: 502 },
    );
  }
}
