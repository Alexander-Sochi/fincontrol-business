import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

export const dynamic = "force-dynamic";

const parsePayload = (rawPayload: string) => {
  const payload = rawPayload.trim();

  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload);
  } catch {
    return payload;
  }
};

const toFiniteNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalizedValue = value.replace(",", ".").trim();

    if (!normalizedValue) {
      return null;
    }

    const parsedValue = Number(normalizedValue);
    return Number.isFinite(parsedValue) ? parsedValue : null;
  }

  return null;
};

const getErrorMessage = (payload: unknown, fallback: string) => {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;

    for (const key of ["error", "message", "title"]) {
      const candidate = record[key];

      if (typeof candidate === "string" && candidate.trim()) {
        return candidate;
      }
    }
  }

  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }

  return fallback;
};

const extractTotalBalance = (payload: unknown): number | null => {
  const directValue = toFiniteNumber(payload);

  if (directValue !== null) {
    return directValue;
  }

  if (!payload || typeof payload !== "object") {
    return null;
  }

  const record = payload as Record<string, unknown>;

  for (const key of [
    "totalBalance",
    "TotalBalance",
    "balance",
    "Balance",
    "currentBalance",
    "CurrentBalance",
    "remainder",
    "Remainder",
  ]) {
    const candidate = toFiniteNumber(record[key]);

    if (candidate !== null) {
      return candidate;
    }
  }

  return null;
};

const sumAccountRemainders = (payload: unknown): number | null => {
  if (!Array.isArray(payload)) {
    return null;
  }

  return payload.reduce((total, item) => {
    if (!item || typeof item !== "object") {
      return total;
    }

    const record = item as Record<string, unknown>;
    const remainder = toFiniteNumber(record.remainder ?? record.Remainder);

    return total + (remainder ?? 0);
  }, 0);
};

const fetchBackendPayload = async (url: string, token: string) => {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      accept: "application/json, text/plain, */*",
    },
    cache: "no-store",
  });

  const rawPayload = await response.text();
  const payload = parsePayload(rawPayload);

  return { response, payload };
};

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const currentBalanceResponse = await fetchBackendPayload(
      `${process.env.URL_BACK}/finapi/AccountBalance/GetCurrent`,
      token,
    );
    const currentBalance = extractTotalBalance(currentBalanceResponse.payload);

    if (currentBalanceResponse.response.ok && currentBalance !== null) {
      return NextResponse.json({ totalBalance: currentBalance });
    }

    const accountsResponse = await fetchBackendPayload(
      `${process.env.URL_BACK}/finapi/Account/Get`,
      token,
    );
    const fallbackBalance = sumAccountRemainders(accountsResponse.payload);

    if (accountsResponse.response.ok && fallbackBalance !== null) {
      return NextResponse.json({ totalBalance: fallbackBalance });
    }

    const errorMessage = !currentBalanceResponse.response.ok
      ? getErrorMessage(
          currentBalanceResponse.payload,
          "Ошибка получения баланса",
        )
      : getErrorMessage(accountsResponse.payload, "Ошибка получения баланса");

    const status = !currentBalanceResponse.response.ok
      ? currentBalanceResponse.response.status
      : accountsResponse.response.status || 500;

    return NextResponse.json({ error: errorMessage }, { status });
  } catch (error) {
    console.error("API current balance error:", error);

    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
