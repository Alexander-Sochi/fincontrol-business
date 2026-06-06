import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

const SYNC_AND_GET_DATE_URL = `${process.env.URL_BACK}/finapi/TransactionLog/SyncAndGetDate`;

function toDateOnly(value: string) {
  // The backend expects date-only values; strip time from date picker payloads.
  return value.includes("T") ? value.split("T")[0] : value;
}

async function readJson(response: Response) {
  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    return null;
  }

  return response.json().catch(() => null);
}

function getErrorMessage(payload: unknown, fallback: string) {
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

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ date: string[] }> },
) {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    if (!process.env.URL_BACK) {
      return NextResponse.json(
        { error: "Сервис журнала операций временно недоступен." },
        { status: 500 },
      );
    }

    const resolvedParams = await params;
    const [rawParamDateFrom, rawParamDateTo] = resolvedParams.date ?? [];
    const body = (await req.json().catch(() => ({}))) as {
      dateFrom?: unknown;
      dateTo?: unknown;
      syncBankStatements?: unknown;
      bankProviders?: unknown;
    };

    // Keep route params for old callers, but prefer the request body for sync options.
    const rawDateFrom =
      typeof body.dateFrom === "string" ? body.dateFrom : rawParamDateFrom;
    const rawDateTo =
      typeof body.dateTo === "string" ? body.dateTo : rawParamDateTo;

    if (!rawDateFrom || !rawDateTo) {
      return NextResponse.json({ error: "Даты не указаны" }, { status: 400 });
    }

    const syncBankStatements =
      typeof body.syncBankStatements === "boolean"
        ? body.syncBankStatements
        : true;
    // Empty provider list means "let backend use its defaults".
    const bankProviders = Array.isArray(body.bankProviders)
      ? body.bankProviders.filter(
          (provider): provider is string =>
            typeof provider === "string" && provider.trim().length > 0,
        )
      : null;

    const payload: {
      dateFrom: string;
      dateTo: string;
      syncBankStatements: boolean;
      bankProviders?: string[];
    } = {
      dateFrom: toDateOnly(rawDateFrom),
      dateTo: toDateOnly(rawDateTo),
      syncBankStatements,
    };

    if (syncBankStatements && bankProviders?.length) {
      payload.bankProviders = bankProviders;
    }

    const response = await fetch(SYNC_AND_GET_DATE_URL, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const responsePayload = await readJson(response);

    if (!response.ok) {
      if (
        responsePayload &&
        typeof responsePayload === "object" &&
        Array.isArray(
          (responsePayload as { transactions?: unknown }).transactions,
        )
      ) {
        return NextResponse.json(responsePayload);
      }

      return NextResponse.json(
        {
          error: getErrorMessage(
            responsePayload,
            "Не удалось получить данные журнала операций за выбранный период",
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(responsePayload ?? { transactions: [] });
  } catch (error) {
    console.error("API transaction SyncAndGetDate error:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
