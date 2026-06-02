import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

const TBANK_ACCESS_TOKEN_URL = `${process.env.URL_BACK}/finapi/TBankAccessToken`;

async function getAccessToken() {
  return (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
}

async function readBackendResponse(response: Response) {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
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

async function proxyTBankRequest(
  endpoint: "Get" | "Post" | "Put" | "Delete",
  init: RequestInit,
  errorMessage: string,
) {
  const token = await getAccessToken();

  if (!token) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  if (!process.env.URL_BACK) {
    return NextResponse.json(
      { error: "Сервис Т-Банка временно недоступен." },
      { status: 500 },
    );
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${TBANK_ACCESS_TOKEN_URL}/${endpoint}`, {
    cache: "no-store",
    ...init,
    headers,
  });

  if (
    response.status === 204 ||
    (response.status === 404 && (endpoint === "Get" || endpoint === "Delete"))
  ) {
    return new NextResponse(null, { status: 204 });
  }

  const payload = await readBackendResponse(response);

  if (!response.ok) {
    return NextResponse.json(
      { error: getBackendMessage(payload, errorMessage) },
      { status: response.status },
    );
  }

  return payload === null
    ? NextResponse.json({ success: true })
    : NextResponse.json(payload);
}

export async function GET() {
  try {
    return await proxyTBankRequest(
      "Get",
      {
        method: "GET",
      },
      "Не удалось получить настройки токена Т-Банка",
    );
  } catch (error) {
    console.error("GET TBank access token error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    return await proxyTBankRequest(
      "Post",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
      "Не удалось сохранить токен Т-Банка",
    );
  } catch (error) {
    console.error("POST TBank access token error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();

    return await proxyTBankRequest(
      "Put",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
      "Не удалось обновить токен Т-Банка",
    );
  } catch (error) {
    console.error("PUT TBank access token error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  try {
    return await proxyTBankRequest(
      "Delete",
      {
        method: "DELETE",
      },
      "Не удалось удалить токен Т-Банка",
    );
  } catch (error) {
    console.error("DELETE TBank access token error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
