import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { buildFinancialApiUrl } from "@/lib/financialApi";

type OneCAction =
  | "status"
  | "test-connection"
  | "connect"
  | "sync-now"
  | "disconnect";

type RouteParams = {
  params: Promise<{
    action: string;
  }>;
};

const ACTION_ENDPOINTS: Record<OneCAction, string> = {
  status: "Status",
  "test-connection": "TestConnection",
  connect: "Connect",
  "sync-now": "SyncNow",
  disconnect: "Disconnect",
};

const FALLBACK_ERRORS: Record<OneCAction, string> = {
  status: "Не удалось получить статус подключения 1С.",
  "test-connection": "Не удалось проверить подключение 1С.",
  connect: "Не удалось сохранить подключение 1С.",
  "sync-now": "Не удалось запустить синхронизацию 1С.",
  disconnect: "Не удалось отключить интеграцию 1С.",
};

function getAction(value: string): OneCAction | null {
  return value === "status" ||
    value === "test-connection" ||
    value === "connect" ||
    value === "sync-now" ||
    value === "disconnect"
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
    message?: unknown;
    error?: unknown;
    title?: unknown;
  };

  for (const value of [data.message, data.error, data.title]) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return fallback;
}

function notFoundResponse() {
  return NextResponse.json(
    {
      message: "Действие для интеграции 1С не найдено.",
      error: "Действие для интеграции 1С не найдено.",
    },
    { status: 404 },
  );
}

async function proxyOneCIntegrationRequest(
  action: OneCAction,
  init: RequestInit,
) {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    return NextResponse.json(
      {
        message: "Сессия истекла. Войдите снова.",
        error: "Сессия истекла. Войдите снова.",
      },
      { status: 401 },
    );
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");

  const response = await fetch(
    buildFinancialApiUrl(`/OneCIntegration/${ACTION_ENDPOINTS[action]}`),
    {
      cache: "no-store",
      ...init,
      headers,
    },
  );

  const payload = await readJson(response);

  if (!response.ok) {
    const message = getBackendMessage(payload, FALLBACK_ERRORS[action]);

    return NextResponse.json(
      { message, error: message },
      { status: response.status },
    );
  }

  return payload === null
    ? NextResponse.json({ success: true })
    : NextResponse.json(payload);
}

export async function GET(_req: Request, { params }: RouteParams) {
  const { action: actionParam } = await params;
  const action = getAction(actionParam);

  if (action !== "status") {
    return notFoundResponse();
  }

  try {
    return await proxyOneCIntegrationRequest(action, { method: "GET" });
  } catch (error) {
    console.error("GET 1C integration status error:", error);
    return NextResponse.json(
      {
        message: "Внутренняя ошибка сервера.",
        error: "Внутренняя ошибка сервера.",
      },
      { status: 500 },
    );
  }
}

export async function POST(req: Request, { params }: RouteParams) {
  const { action: actionParam } = await params;
  const action = getAction(actionParam);

  if (
    action !== "test-connection" &&
    action !== "connect" &&
    action !== "sync-now"
  ) {
    return notFoundResponse();
  }

  try {
    const body = await req.text();

    return await proxyOneCIntegrationRequest(action, {
      method: "POST",
      headers: {
        "Content-Type": req.headers.get("content-type") ?? "application/json",
      },
      body,
    });
  } catch (error) {
    console.error("POST 1C integration error:", error);
    return NextResponse.json(
      {
        message: "Внутренняя ошибка сервера.",
        error: "Внутренняя ошибка сервера.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const { action: actionParam } = await params;
  const action = getAction(actionParam);

  if (action !== "disconnect") {
    return notFoundResponse();
  }

  try {
    return await proxyOneCIntegrationRequest(action, { method: "DELETE" });
  } catch (error) {
    console.error("DELETE 1C integration error:", error);
    return NextResponse.json(
      {
        message: "Внутренняя ошибка сервера.",
        error: "Внутренняя ошибка сервера.",
      },
      { status: 500 },
    );
  }
}
