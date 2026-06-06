import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

type ApiErrorPayload = {
  error?: string;
  message?: string;
  title?: string;
  details?: unknown;
  [key: string]: unknown;
};

export type ReadBackendPayloadResult = {
  payload: unknown;
  rawText: string;
  parseError: boolean;
};

export function getBackendBaseUrl() {
  const value = process.env.URL_BACK?.trim();

  if (!value) {
    return null;
  }

  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export function buildUnauthorizedResponse(
  message = "Сессия истекла. Войдите снова.",
) {
  return NextResponse.json({ message }, { status: 401 });
}

export function buildBadRequestResponse(message: string) {
  return NextResponse.json({ message }, { status: 400 });
}

export function buildServiceUnavailableResponse() {
  return NextResponse.json(
    { message: "Сервис временно недоступен. Попробуйте позже." },
    { status: 500 },
  );
}

export async function resolveAuthorizationHeader() {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    return null;
  }

  return `Bearer ${token}`;
}

function extractMessage(payload: unknown, fallback: string) {
  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return fallback;
  }

  const candidate = payload as ApiErrorPayload;

  if (typeof candidate.message === "string" && candidate.message.trim()) {
    return candidate.message.trim();
  }

  if (typeof candidate.error === "string" && candidate.error.trim()) {
    return candidate.error.trim();
  }

  if (typeof candidate.title === "string" && candidate.title.trim()) {
    return candidate.title.trim();
  }

  return fallback;
}

export async function readBackendPayload(
  response: Response,
): Promise<ReadBackendPayloadResult> {
  const rawText = (await response.text()).trim();

  if (!rawText) {
    return {
      payload: null,
      rawText,
      parseError: false,
    };
  }

  const contentType = response.headers.get("content-type") ?? "";
  // Some backend methods send JSON as text/plain, so content-type is not enough.
  const looksLikeJson =
    contentType.includes("application/json") ||
    rawText.startsWith("{") ||
    rawText.startsWith("[") ||
    rawText.startsWith('"');

  if (!looksLikeJson) {
    return {
      payload: rawText,
      rawText,
      parseError: false,
    };
  }

  try {
    return {
      payload: JSON.parse(rawText) as unknown,
      rawText,
      parseError: false,
    };
  } catch {
    return {
      payload: null,
      rawText,
      parseError: true,
    };
  }
}

export function unwrapNestedJsonPayload(payload: unknown): unknown {
  let currentPayload = payload;

  // Several legacy endpoints double-encode JSON; unwrap a few safe levels only.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (typeof currentPayload !== "string") {
      return currentPayload;
    }

    const trimmedPayload = currentPayload.trim();

    if (!trimmedPayload) {
      return trimmedPayload;
    }

    const looksLikeJson =
      trimmedPayload.startsWith("[") ||
      trimmedPayload.startsWith("{") ||
      trimmedPayload === "null" ||
      trimmedPayload === "true" ||
      trimmedPayload === "false" ||
      /^-?\d+(\.\d+)?$/.test(trimmedPayload);

    if (!looksLikeJson) {
      return currentPayload;
    }

    try {
      currentPayload = JSON.parse(trimmedPayload) as unknown;
    } catch {
      return currentPayload;
    }
  }

  return currentPayload;
}

export function buildProxyErrorResponse(
  status: number,
  payload: unknown,
  fallbackMessage: string,
) {
  const message = extractMessage(payload, fallbackMessage);
  const body: Record<string, unknown> = { message };

  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    Object.assign(body, payload);
  } else if (typeof payload === "string" && payload.trim()) {
    body.details = payload.trim();
  }

  return NextResponse.json(body, { status });
}
