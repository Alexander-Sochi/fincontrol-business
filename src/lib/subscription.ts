import type {
  SubscriptionCheckoutPayload,
  SubscriptionCheckoutResult,
  SubscriptionPlan,
} from "@/types/subscription";

type ApiEnvelope<T> = {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
  details?: unknown;
};

const isHtmlLike = (value: string) => {
  const trimmedValue = value.trim().toLowerCase();

  return (
    trimmedValue.startsWith("<!doctype html") ||
    trimmedValue.startsWith("<html") ||
    trimmedValue.includes("<head") ||
    trimmedValue.includes("<body")
  );
};

const parseResponsePayload = async (response: Response): Promise<unknown> => {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text || null;
};

const extractNestedMessage = (value: unknown): string | null => {
  if (!value) {
    return null;
  }

  if (typeof value === "string" && value.trim()) {
    if (isHtmlLike(value)) {
      return null;
    }

    return value;
  }

  if (typeof value === "object") {
    const messageCandidate = (value as { message?: unknown }).message;
    const errorCandidate = (value as { error?: unknown }).error;

    if (typeof messageCandidate === "string" && messageCandidate.trim()) {
      return messageCandidate;
    }

    if (typeof errorCandidate === "string" && errorCandidate.trim()) {
      return errorCandidate;
    }
  }

  return null;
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

const extractResponseMessage = (payload: unknown, fallback: string): string => {
  if (!payload) {
    return fallback;
  }

  if (typeof payload === "string" && payload.trim()) {
    if (isHtmlLike(payload)) {
      return fallback;
    }

    return payload;
  }

  if (typeof payload === "object") {
    const typedPayload = payload as ApiEnvelope<unknown>;

    const directMessage =
      extractNestedMessage(typedPayload.message) ||
      extractNestedMessage(typedPayload.error);

    if (directMessage) {
      return directMessage;
    }

    const detailsMessage = extractNestedMessage(typedPayload.details);

    if (detailsMessage) {
      return detailsMessage;
    }
  }

  return fallback;
};

const normalizePlansPayload = (payload: unknown): SubscriptionPlan[] => {
  if (Array.isArray(payload)) {
    return payload as SubscriptionPlan[];
  }

  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as ApiEnvelope<SubscriptionPlan[]>).data)
  ) {
    return (payload as ApiEnvelope<SubscriptionPlan[]>).data ?? [];
  }

  return [];
};

const normalizeCheckoutPayload = (
  payload: unknown,
): SubscriptionCheckoutResult | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  if ("data" in payload && payload.data && typeof payload.data === "object") {
    return payload.data as SubscriptionCheckoutResult;
  }

  if ("checkoutUrl" in payload) {
    return payload as SubscriptionCheckoutResult;
  }

  return null;
};

const createIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `subscription-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const fetchSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  const response = await fetch("/api/subscription/plans", {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  const payload = await parseResponsePayload(response);

  if (!response.ok) {
    throw new Error(
      extractResponseMessage(payload, "Не удалось получить список тарифов."),
    );
  }

  const plans = normalizePlansPayload(payload);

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

  const payload = await parseResponsePayload(response);

  if (!response.ok) {
    throw new Error(
      extractResponseMessage(payload, "Не удалось создать оплату."),
    );
  }

  const result = normalizeCheckoutPayload(payload);

  if (!result?.checkoutUrl) {
    throw new Error("Сервис оплаты вернул неполный ответ.");
  }

  return result;
};
