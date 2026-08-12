import { NextResponse } from "next/server";

import { proxyBankOAuthRequest, proxyWbBankSyncRequest } from "../../shared";

type RouteParams = {
  params: Promise<{
    provider: string;
    action: string;
  }>;
};

function parseDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function isFutureDateOnly(date: Date) {
  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  return date > today;
}

export async function GET(req: Request, { params }: RouteParams) {
  const { provider, action } = await params;

  if (action !== "status" && action !== "connect") {
    return NextResponse.json(
      { error: "Действие для подключения банка не найдено." },
      { status: 404 },
    );
  }

  const initialImportFrom = new URL(req.url).searchParams
    .get("initialImportFrom")
    ?.trim();
  const initialImportFromDate = initialImportFrom
    ? parseDateOnly(initialImportFrom)
    : null;

  if (action === "connect" && initialImportFrom) {
    if (!initialImportFromDate) {
      return NextResponse.json(
        { error: "Укажите дату начала загрузки в формате ГГГГ-ММ-ДД." },
        { status: 400 },
      );
    }

    if (isFutureDateOnly(initialImportFromDate)) {
      return NextResponse.json(
        { error: "Дата начала загрузки из банка не может быть в будущем." },
        { status: 400 },
      );
    }
  }

  try {
    return await proxyBankOAuthRequest(
      provider,
      action,
      { method: "GET" },
      action === "connect" && initialImportFrom
        ? { initialImportFrom }
        : undefined,
    );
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
