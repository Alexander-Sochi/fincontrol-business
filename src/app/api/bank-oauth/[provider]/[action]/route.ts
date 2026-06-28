import { NextResponse } from "next/server";

import { proxyBankOAuthRequest, proxyWbBankSyncRequest } from "../../shared";

type RouteParams = {
  params: Promise<{
    provider: string;
    action: string;
  }>;
};

export async function GET(_req: Request, { params }: RouteParams) {
  const { provider, action } = await params;

  if (action !== "status" && action !== "connect") {
    return NextResponse.json(
      { error: "Действие для подключения банка не найдено." },
      { status: 404 },
    );
  }

  try {
    return await proxyBankOAuthRequest(provider, action, { method: "GET" });
  } catch (error) {
    console.error("GET bank OAuth error:", error);
    return NextResponse.json(
      { error: "Не удалось выполнить действие. Попробуйте позже." },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const { provider, action } = await params;

  if (action !== "disconnect") {
    return NextResponse.json(
      { error: "Действие для подключения банка не найдено." },
      { status: 404 },
    );
  }

  try {
    return await proxyBankOAuthRequest(provider, action, { method: "DELETE" });
  } catch (error) {
    console.error("DELETE bank OAuth error:", error);
    return NextResponse.json(
      { error: "Не удалось отключить банк. Попробуйте позже." },
      { status: 500 },
    );
  }
}

export async function POST(req: Request, { params }: RouteParams) {
  const { provider, action } = await params;

  if (provider !== "wb-bank" || action !== "sync") {
    return NextResponse.json(
      { error: "Действие для подключения банка не найдено." },
      { status: 404 },
    );
  }

  const body = (await req.json().catch(() => null)) as {
    from?: unknown;
    to?: unknown;
    accountNumbers?: unknown;
    limit?: unknown;
  } | null;

  if (!body || typeof body.from !== "string" || !body.from.trim()) {
    return NextResponse.json(
      { error: "Укажите дату начала загрузки операций." },
      { status: 400 },
    );
  }

  const payload = {
    from: body.from.trim(),
    ...(typeof body.to === "string" && body.to.trim()
      ? { to: body.to.trim() }
      : {}),
    ...(Array.isArray(body.accountNumbers)
      ? {
          accountNumbers: body.accountNumbers.filter(
            (value): value is string =>
              typeof value === "string" && Boolean(value.trim()),
          ),
        }
      : {}),
    ...(typeof body.limit === "number" && Number.isFinite(body.limit)
      ? { limit: body.limit }
      : {}),
  };

  try {
    return await proxyWbBankSyncRequest({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return NextResponse.json(
      { error: "Не удалось загрузить операции WB Банка. Попробуйте позже." },
      { status: 500 },
    );
  }
}
