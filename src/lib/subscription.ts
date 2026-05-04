import type {
  SubscriptionCheckoutPayload,
  SubscriptionCheckoutResult,
  SubscriptionPlan,
} from "@/types/subscription";
import {
  getSubscriptionApiErrorMessage,
  normalizeSubscriptionCheckoutPayload,
  normalizeSubscriptionPlansPayload,
  parseSubscriptionApiPayload,
} from "@/lib/subscriptionApi";

const createIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `subscription-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const getApiErrorMessage = (
  error: unknown,
  fallback: string,
): string => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return fallback;
};

export const fetchSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  const response = await fetch("/api/subscription/plans", {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  const payload = await parseSubscriptionApiPayload(response);

  if (!response.ok) {
    throw new Error(
      getSubscriptionApiErrorMessage(
        payload,
        "Не удалось получить список тарифов.",
      ),
    );
  }

  const plans = normalizeSubscriptionPlansPayload(payload);

  if (!plans.length) {
    throw new Error("Список тарифов пока пуст.");
  }

  return plans;
};

export const createSubscriptionCheckout = async (
  input: SubscriptionCheckoutPayload,
): Promise<SubscriptionCheckoutResult> => {
  const response = await fetch("/api/subscription/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "Idempotency-Key": createIdempotencyKey(),
    },
    body: JSON.stringify(input),
  });

  const payload = await parseSubscriptionApiPayload(response);

  if (!response.ok) {
    throw new Error(
      getSubscriptionApiErrorMessage(payload, "Не удалось создать оплату."),
    );
  }

  const result = normalizeSubscriptionCheckoutPayload(payload);

  if (!result?.checkoutUrl) {
    throw new Error("Сервис оплаты вернул неполный ответ.");
  }

  return result;
};
