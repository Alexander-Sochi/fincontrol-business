import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

export type BankOAuthProvider =
  | "tbank"
  | "sber"
  | "alfa"
  | "tochka"
  | "vtb"
  | "zenmoney";
export type BankOAuthAction = "status" | "connect" | "disconnect";

const BANK_OAUTH_CONFIG: Record<
  BankOAuthProvider,
  { label: string; segment: string }
> = {
  tbank: { label: "Т-Банк", segment: "TBankOAuth" },
  sber: { label: "СберБизнес", segment: "SberOAuth" },
  alfa: { label: "Альфа-Банк", segment: "AlfaOAuth" },
  tochka: { label: "Точка Банк", segment: "TochkaOAuth" },
  vtb: { label: "ВТБ", segment: "VtbOAuth" },
  zenmoney: { label: "ДзенМани", segment: "ZenMoneyOAuth" },
};

const ACTION_SEGMENTS: Record<BankOAuthAction, string> = {
  status: "Status",
  connect: "Connect",
  disconnect: "Disconnect",
};

function getFinapiBaseUrl() {
  const backendUrl = (process.env.URL_BACK ?? "https://core.fintandem.ru")
    .trim()
    .replace(/\/+$/, "");

  return backendUrl.endsWith("/finapi") ? backendUrl : `${backendUrl}/finapi`;
}

function getProvider(value: string): BankOAuthProvider | null {
  return value === "tbank" ||
    value === "sber" ||
    value === "alfa" ||
    value === "tochka" ||
    value === "vtb" ||
    value === "zenmoney"
    ? value
    : null;
}

function getAction(value: string): BankOAuthAction | null {
  return value === "status" || value === "connect" || value === "disconnect"
    ? value
    : null;
}

async function readJson(response: Response) {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    return null;
  }

  return response.json().catch(() => null);
}

function getBackendMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const data = payload as {
    error?: unknown;
    message?: unknown;
    title?: unknown;
  };

  if (typeof data.error === "string" && data.error.trim()) {
    return data.error;
  }

  if (typeof data.message === "string" && data.message.trim()) {
    return data.message;
  }

  if (typeof data.title === "string" && data.title.trim()) {
    return data.title;
  }

  return fallback;
}

export async function proxyBankOAuthRequest(
  providerParam: string,
  actionParam: string,
  init: RequestInit,
) {
  const provider = getProvider(providerParam);
  const action = getAction(actionParam);

  if (!provider || !action) {
    return NextResponse.json(
      { error: "Подключение банка не найдено." },
      { status: 404 },
    );
  }

  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    return NextResponse.json(
      { error: "Сессия истекла. Войдите снова." },
      { status: 401 },
    );
  }

  const bank = BANK_OAUTH_CONFIG[provider];
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(
    `${getFinapiBaseUrl()}/${bank.segment}/${ACTION_SEGMENTS[action]}`,
    {
      cache: "no-store",
      ...init,
      headers,
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    return NextResponse.json(
      {
        error: getBackendMessage(
          payload,
          `Не удалось выполнить действие для ${bank.label}.`,
        ),
      },
      { status: response.status },
    );
  }

  return payload === null
    ? NextResponse.json({ success: true })
    : NextResponse.json(payload);
}
