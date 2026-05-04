import type {
  SubscriptionCheckoutPayload,
  SubscriptionCheckoutResult,
  SubscriptionPlan,
  SubscriptionPlanPeriod,
} from "@/types/subscription";

type ApiEnvelope<T> = {
  success?: boolean;
  data?: T;
  message?: unknown;
  error?: unknown;
  details?: unknown;
};

type ErrorPayloadShape = {
  details?: unknown;
  error?: unknown;
  message?: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isHtmlLike = (value: string) => {
  const trimmedValue = value.trim().toLowerCase();

  return (
    trimmedValue.startsWith("<!doctype html") ||
    trimmedValue.startsWith("<html") ||
    trimmedValue.includes("<head") ||
    trimmedValue.includes("<body")
  );
};

export const parseSubscriptionApiPayload = async (
  response: Response,
): Promise<unknown> => {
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

  if (typeof value === "string" && value.trim() && !isHtmlLike(value)) {
    return value;
  }

  if (!isRecord(value)) {
    return null;
  }

  const messageCandidate = value.message;
  const errorCandidate = value.error;

  if (
    typeof messageCandidate === "string" &&
    messageCandidate.trim() &&
    !isHtmlLike(messageCandidate)
  ) {
    return messageCandidate;
  }

  if (
    typeof errorCandidate === "string" &&
    errorCandidate.trim() &&
    !isHtmlLike(errorCandidate)
  ) {
    return errorCandidate;
  }

  return null;
};

export const getSubscriptionApiErrorMessage = (
  payload: unknown,
  fallback: string,
): string => {
  if (!payload) {
    return fallback;
  }

  if (typeof payload === "string") {
    return payload.trim() && !isHtmlLike(payload) ? payload : fallback;
  }

  if (!isRecord(payload)) {
    return fallback;
  }

  return (
    extractNestedMessage(payload.message) ||
    extractNestedMessage(payload.error) ||
    extractNestedMessage(payload.details) ||
    fallback
  );
};

export const normalizeSubscriptionErrorPayload = (
  payload: unknown,
  fallback: string,
) => {
  const source = isRecord(payload) ? (payload as ErrorPayloadShape) : undefined;
  const message = getSubscriptionApiErrorMessage(payload, fallback);
  const error =
    typeof source?.error === "string" && source.error.trim() && !isHtmlLike(source.error)
      ? source.error
      : undefined;
  const details = source?.details;

  return {
    success: false as const,
    ...(details !== undefined ? { details } : {}),
    ...(error ? { error } : {}),
    message,
  };
};

const isSubscriptionPlanPeriod = (
  value: unknown,
): value is SubscriptionPlanPeriod => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.months === "number" &&
    Number.isFinite(value.months) &&
    value.months > 0 &&
    typeof value.discountAmount === "number" &&
    Number.isFinite(value.discountAmount) &&
    typeof value.totalAmount === "number" &&
    Number.isFinite(value.totalAmount)
  );
};

const isSubscriptionPlan = (value: unknown): value is SubscriptionPlan => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.planCode === "string" &&
    value.planCode.trim().length > 0 &&
    typeof value.name === "string" &&
    value.name.trim().length > 0 &&
    typeof value.monthlyPrice === "number" &&
    Number.isFinite(value.monthlyPrice) &&
    typeof value.currency === "string" &&
    value.currency.trim().length > 0 &&
    Array.isArray(value.periods) &&
    value.periods.length > 0 &&
    value.periods.every(isSubscriptionPlanPeriod)
  );
};

const isSubscriptionCheckoutResult = (
  value: unknown,
): value is SubscriptionCheckoutResult => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.checkoutUrl === "string" &&
    value.checkoutUrl.trim().length > 0 &&
    (value.orderId === undefined || typeof value.orderId === "string") &&
    (value.paymentStatus === undefined ||
      typeof value.paymentStatus === "string") &&
    (value.planCode === undefined || typeof value.planCode === "string") &&
    (value.months === undefined ||
      (typeof value.months === "number" && Number.isFinite(value.months))) &&
    (value.monthlyPrice === undefined ||
      (typeof value.monthlyPrice === "number" &&
        Number.isFinite(value.monthlyPrice))) &&
    (value.discountAmount === undefined ||
      (typeof value.discountAmount === "number" &&
        Number.isFinite(value.discountAmount))) &&
    (value.totalAmount === undefined ||
      (typeof value.totalAmount === "number" &&
        Number.isFinite(value.totalAmount))) &&
    (value.currency === undefined || typeof value.currency === "string")
  );
};

export const normalizeSubscriptionPlansPayload = (
  payload: unknown,
): SubscriptionPlan[] => {
  const source = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray((payload as ApiEnvelope<unknown[]>).data)
      ? (payload as ApiEnvelope<unknown[]>).data
      : null;

  if (!source) {
    return [];
  }

  return source.filter(isSubscriptionPlan);
};

export const normalizeSubscriptionCheckoutPayload = (
  payload: unknown,
): SubscriptionCheckoutResult | null => {
  const source =
    isRecord(payload) && isRecord((payload as ApiEnvelope<unknown>).data)
      ? (payload as ApiEnvelope<unknown>).data
      : payload;

  return isSubscriptionCheckoutResult(source) ? source : null;
};

export const isSubscriptionCheckoutPayload = (
  value: unknown,
): value is SubscriptionCheckoutPayload => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.planCode === "string" &&
    value.planCode.trim().length > 0 &&
    typeof value.months === "number" &&
    Number.isFinite(value.months) &&
    value.months > 0 &&
    typeof value.successUrl === "string" &&
    value.successUrl.trim().length > 0 &&
    typeof value.failUrl === "string" &&
    value.failUrl.trim().length > 0
  );
};
