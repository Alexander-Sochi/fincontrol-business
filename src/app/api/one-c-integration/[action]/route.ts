import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import { buildFinancialApiUrl } from "@/lib/financialApi";

type OneCAction =
  | "status"
  | "test-connection"
  | "connect"
  | "organizations"
  | "stored-organizations"
  | "chart-of-accounts"
  | "stored-chart-of-accounts"
  | "save-account-settings"
  | "sync"
  | "sync-status"
  | "sync-history"
  | "retry"
  | "entries"
  | "documents"
  | "balances"
  | "errors"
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
  organizations: "Organizations",
  "stored-organizations": "StoredOrganizations",
  "chart-of-accounts": "ChartOfAccounts",
  "stored-chart-of-accounts": "StoredChartOfAccounts",
  "save-account-settings": "SaveAccountSettings",
  sync: "Sync",
  "sync-status": "SyncStatus",
  "sync-history": "SyncHistory",
  retry: "Retry",
  entries: "Entries",
  documents: "Documents",
  balances: "Balances",
  errors: "Errors",
  "sync-now": "SyncNow",
  disconnect: "Disconnect",
};

const GET_ACTIONS = new Set<OneCAction>([
  "status",
  "stored-organizations",
  "stored-chart-of-accounts",
  "sync-status",
  "sync-history",
  "entries",
  "documents",
  "balances",
  "errors",
]);

const POST_ACTIONS = new Set<OneCAction>([
  "test-connection",
  "connect",
  "organizations",
  "chart-of-accounts",
  "save-account-settings",
  "sync",
  "retry",
  "sync-now",
]);

function getAction(value: string): OneCAction | null {
  return Object.prototype.hasOwnProperty.call(ACTION_ENDPOINTS, value)
    ? (value as OneCAction)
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
  req: Request,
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

  const requestUrl = new URL(req.url);
  const backendPath = `/OneCIntegration/${ACTION_ENDPOINTS[action]}${requestUrl.search}`;
  const response = await fetch(buildFinancialApiUrl(backendPath), {
    cache: "no-store",
    ...init,
    headers,
  });

  const payload = await readJson(response);

  if (!response.ok) {
    const message = getBackendMessage(
      payload,
      "Не удалось выполнить действие интеграции 1С.",
    );

    return NextResponse.json(
      { message, error: message },
      { status: response.status },
    );
  }

  return payload === null
    ? NextResponse.json({ success: true })
    : NextResponse.json(payload);
}

export async function GET(req: Request, { params }: RouteParams) {
  const { action: actionParam } = await params;
  const action = getAction(actionParam);

  if (!action || !GET_ACTIONS.has(action)) {
    return notFoundResponse();
  }

  try {
    return await proxyOneCIntegrationRequest(req, action, { method: "GET" });
  } catch (error) {
    console.error("GET 1C integration error:", error);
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

  if (!action || !POST_ACTIONS.has(action)) {
    return notFoundResponse();
  }

  try {
    const body = await req.text();

    return await proxyOneCIntegrationRequest(req, action, {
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

export async function DELETE(req: Request, { params }: RouteParams) {
  const { action: actionParam } = await params;
  const action = getAction(actionParam);

  if (action !== "disconnect") {
    return notFoundResponse();
  }

  try {
    return await proxyOneCIntegrationRequest(req, action, { method: "DELETE" });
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
