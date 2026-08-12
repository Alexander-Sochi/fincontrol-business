import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import {
  BANK_OAUTH_PROVIDERS,
  type BankOAuthProvider,
} from "@/lib/bankIntegrationApi";

export type BankOAuthAction = "status" | "connect" | "disconnect";

const BANK_OAUTH_CONFIG: Record<
  BankOAuthProvider,
  { label: string; segment: string }
> = {
  tbank: { label: "Т-Банк", segment: "TBankOAuth" },
  modulbank: { label: "Модульбанк", segment: "ModulBankOAuth" },
  raiffeisen: {
    label: "Райффайзенбанк",
    segment: "RaiffeisenBankOAuth",
  },
  "wb-bank": { label: "WB Банк", segment: "WbBankOAuth" },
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

export async function proxyBankStatementSyncStatusByJobRequest(jobId: number) {
  return proxyFinapiRequest(
    `BankApiStatements/sync-status/${jobId}`,
    { method: "GET" },
    "Не удалось получить статус загрузки выписок.",
  );
}

export async function proxyBankStatementSyncStatusRequest(
  bankCodeParam: string,
) {
  const bankCode = getProvider(bankCodeParam);

  if (!bankCode) {
    return NextResponse.json(
      { error: "Подключение банка не найдено." },
      { status: 404 },
    );
  }

  return proxyFinapiRequest(
    `BankApiStatements/sync/status?bankCode=${encodeURIComponent(bankCode)}`,
    { method: "GET" },
    "Не удалось получить статус загрузки выписок.",
  );
}

export async function proxyBankStatementSyncEnqueueRequest(
  bankCodeParam: string,
) {
  const bankCode = getProvider(bankCodeParam);

  if (!bankCode) {
    return NextResponse.json(
      { error: "Подключение банка не найдено." },
      { status: 404 },
    );
  }

  return proxyFinapiRequest(
    `BankApiStatements/${encodeURIComponent(bankCode)}/sync/enqueue`,
    { method: "POST" },
    "Не удалось повторить загрузку выписок.",
  );
}

function getProvider(value: string): BankOAuthProvider | null {
  return BANK_OAUTH_PROVIDERS.includes(value as BankOAuthProvider)
    ? (value as BankOAuthProvider)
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

  if (typeof data.message === "string" && data.message.trim()) {
    return data.message;
  }

  if (typeof data.error === "string" && data.error.trim()) {
    return data.error;
  }

  if (typeof data.title === "string" && data.title.trim()) {
    return data.title;
  }

  return fallback;
}

async function proxyFinapiRequest(
  endpoint: string,
  init: RequestInit,
  fallbackError: string,
) {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    return NextResponse.json(
      { error: "Сессия истекла. Войдите снова." },
      { status: 401 },
    );
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${getFinapiBaseUrl()}/${endpoint}`, {
    cache: "no-store",
    ...init,
    headers,
  });

  const payload = await readJson(response);

  if (!response.ok) {
    const message = getBackendMessage(payload, fallbackError);

    return NextResponse.json(
      { error: message, message },
      { status: response.status },
    );
  }

  return payload === null
    ? NextResponse.json({ success: true })
    : NextResponse.json(payload);
}

export async function proxyBankOAuthRequest(
  providerParam: string,
  actionParam: string,
  init: RequestInit,
  query?: Record<string, string>,
) {
  const provider = getProvider(providerParam);
  const action = getAction(actionParam);

  if (!provider || !action) {
    return NextResponse.json(
      { error: "Подключение банка не найдено." },
      { status: 404 },
    );
  }

  const bank = BANK_OAUTH_CONFIG[provider];
  const queryString = query ? new URLSearchParams(query).toString() : "";

  return proxyFinapiRequest(
    `${bank.segment}/${ACTION_SEGMENTS[action]}${queryString ? `?${queryString}` : ""}`,
    init,
    `Не удалось выполнить действие для ${bank.label}.`,
  );
}

export async function proxyWbBankSyncRequest(init: RequestInit) {
  return proxyFinapiRequest(
    "BankApiStatements/wb-bank/sync",
    init,
    "Не удалось загрузить операции WB Банка.",
  );
}
