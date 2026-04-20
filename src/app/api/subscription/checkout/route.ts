import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import {
  fetchSubscriptionBackend,
  getSubscriptionCheckoutBackendPaths,
} from "@/lib/subscriptionBackend";

const isHtmlLike = (value: string) => {
  const trimmedValue = value.trim().toLowerCase();

  return (
    trimmedValue.startsWith("<!doctype html") ||
    trimmedValue.startsWith("<html") ||
    trimmedValue.includes("<head") ||
    trimmedValue.includes("<body")
  );
};

const getResponseMessage = (payload: unknown, fallback: string) => {
  if (typeof payload === "string" && payload.trim()) {
    if (isHtmlLike(payload)) {
      return fallback;
    }

    return payload;
  }

  if (payload && typeof payload === "object") {
    const typedPayload = payload as {
      message?: unknown;
      error?: unknown;
      details?: unknown;
    };

    if (
      typeof typedPayload.message === "string" &&
      typedPayload.message.trim() &&
      !isHtmlLike(typedPayload.message)
    ) {
      return typedPayload.message;
    }

    if (
      typeof typedPayload.error === "string" &&
      typedPayload.error.trim() &&
      !isHtmlLike(typedPayload.error)
    ) {
      return typedPayload.error;
    }

    if (
      typeof typedPayload.details === "string" &&
      typedPayload.details.trim() &&
      !isHtmlLike(typedPayload.details)
    ) {
      return typedPayload.details;
    }
  }

  return fallback;
};

export async function POST(req: NextRequest) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Не авторизован" },
        { status: 401 },
      );
    }

    const idempotencyKey = req.headers.get("Idempotency-Key");
    const body = await req.json();

    const { attempts, payload, response, resolvedUrl } =
      await fetchSubscriptionBackend({
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(idempotencyKey
            ? {
                "Idempotency-Key": idempotencyKey,
              }
            : {}),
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
        {
          success: false,
          message: getResponseMessage(
            payload,
            "Не удалось создать оплату подписки.",
          ),
        },
        { status: response.status },
      );
    }

    if (payload && typeof payload === "object") {
      return NextResponse.json(payload, { status: response.status });
    }

    return NextResponse.json(
      { success: true, data: payload },
      { status: response.status },
    );
  } catch (error) {
    console.error("Subscription checkout API error", error);

    return NextResponse.json(
      {
        success: false,
        message: "Внутренняя ошибка при создании оплаты подписки.",
      },
      { status: 500 },
    );
  }
}
