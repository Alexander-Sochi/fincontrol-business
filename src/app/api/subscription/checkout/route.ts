import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import {
  getSubscriptionApiErrorMessage,
  isSubscriptionCheckoutPayload,
  normalizeSubscriptionCheckoutPayload,
  normalizeSubscriptionErrorPayload,
} from "@/lib/subscriptionApi";
import {
  fetchSubscriptionBackend,
  getSubscriptionCheckoutBackendPaths,
} from "@/lib/subscriptionBackend";

export async function POST(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        {
          error: "unauthorized",
          message: "Не авторизован",
          success: false,
        },
        { status: 401 },
      );
    }

    const body = await req.json();

    if (!isSubscriptionCheckoutPayload(body)) {
      return NextResponse.json(
        {
          error: "invalid_payload",
          message: "Некорректные параметры оплаты подписки.",
          success: false,
        },
        { status: 400 },
      );
    }

    const idempotencyKey = req.headers.get("Idempotency-Key");
    const { attempts, payload, response, resolvedUrl } =
      await fetchSubscriptionBackend({
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        },
        body: JSON.stringify(body),
        pathCandidates: getSubscriptionCheckoutBackendPaths(),
      });

    if (!response.ok) {
      console.error("Subscription checkout backend error:", {
        attempts,
        resolvedUrl,
      });

      return NextResponse.json(
        normalizeSubscriptionErrorPayload(
          payload,
          "Не удалось создать оплату подписки.",
        ),
        { status: response.status },
      );
    }

    if (
      payload &&
      typeof payload === "object" &&
      "success" in payload &&
      payload.success === false
    ) {
      return NextResponse.json(
        normalizeSubscriptionErrorPayload(
          payload,
          getSubscriptionApiErrorMessage(
            payload,
            "Не удалось создать оплату подписки.",
          ),
        ),
        { status: 502 },
      );
    }

    const result = normalizeSubscriptionCheckoutPayload(payload);

    if (!result?.checkoutUrl) {
      return NextResponse.json(
        {
          error: "invalid_backend_response",
          message: "Сервис оплаты вернул неполный ответ.",
          success: false,
        },
        { status: 502 },
      );
    }

    if (payload && typeof payload === "object") {
      return NextResponse.json(payload, { status: response.status });
    }

    return NextResponse.json(
      { success: true, data: result },
      { status: response.status },
    );
  } catch (error) {
    console.error("Subscription checkout API error", error);

    return NextResponse.json(
      {
        error: "internal_error",
        message: "Внутренняя ошибка при создании оплаты подписки.",
        success: false,
      },
      { status: 500 },
    );
  }
}
