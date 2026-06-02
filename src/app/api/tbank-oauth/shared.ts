import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

function getFinapiBaseUrl() {
  const backendUrl = (process.env.URL_BACK ?? "https://core.fintandem.ru")
    .trim()
    .replace(/\/+$/, "");

  return backendUrl.endsWith("/finapi") ? backendUrl : `${backendUrl}/finapi`;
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

export async function proxyTBankOAuthRequest(
  endpoint: "Status" | "Connect" | "Disconnect",
  init: RequestInit,
  fallbackError: string,
) {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${getFinapiBaseUrl()}/TBankOAuth/${endpoint}`, {
    cache: "no-store",
    ...init,
    headers,
  });

  const payload = await readJson(response);

  if (!response.ok) {
    return NextResponse.json(
      { error: getBackendMessage(payload, fallbackError) },
      { status: response.status },
    );
  }

  return payload === null
    ? NextResponse.json({ success: true })
    : NextResponse.json(payload);
}
