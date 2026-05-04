import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import {
  getSubscriptionApiErrorMessage,
  normalizeSubscriptionErrorPayload,
} from "@/lib/subscriptionApi";
import {
  fetchSubscriptionBackend,
  getSubscriptionPlansBackendPaths,
} from "@/lib/subscriptionBackend";

export async function GET() {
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

    const { attempts, payload, response, resolvedUrl } =
      await fetchSubscriptionBackend({
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
        pathCandidates: getSubscriptionPlansBackendPaths(),
      });

    if (!response.ok) {
      console.error("Subscription plans backend error:", {
        attempts,
        resolvedUrl,
      });

      return NextResponse.json(
        normalizeSubscriptionErrorPayload(
          payload,
          "Не удалось получить тарифы подписки.",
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
            "Не удалось получить тарифы подписки.",
          ),
        ),
        { status: 502 },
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
    console.error("Subscription plans API error", error);

    return NextResponse.json(
      {
        error: "internal_error",
        message: "Внутренняя ошибка при получении тарифов подписки.",
        success: false,
      },
      { status: 500 },
    );
  }
}
