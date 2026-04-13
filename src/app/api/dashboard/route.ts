import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

export const dynamic = "force-dynamic";

interface DashboardApiResponse {
  AccountBalance: number;
  IncomeLast7Days: number;
  RevenueLastMonth: number;
  PaymentsNext7Days: number;
  CashGap7Days: number;
  CashRunwayDays: number;
  GrossMarginPercent: number;
  NetProfitLastMonth: number;
  OperatingExpensesLastMonth: number;
  PaymentsLast7Days: number;
  PlanExecutionPercent: number;
  IsPlanCoveredByBalance: boolean;
}

async function safeParseJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function parsePayload(rawPayload: string) {
  const payload = rawPayload.trim();

  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload);
  } catch {
    return payload;
  }
}

function toFiniteNumber(value: unknown): number | null {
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
}

function toBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (value === 1) {
      return true;
    }

    if (value === 0) {
      return false;
    }
  }

  if (typeof value === "string") {
    const normalizedValue = value.trim().toLowerCase();

    if (["true", "1", "yes", "y"].includes(normalizedValue)) {
      return true;
    }

    if (["false", "0", "no", "n"].includes(normalizedValue)) {
      return false;
    }
  }

  return null;
}

function unwrapDashboardPayload(payload: unknown): Record<string, unknown> | null {
  if (!payload) {
    return null;
  }

  if (Array.isArray(payload)) {
    return payload.length === 1 ? unwrapDashboardPayload(payload[0]) : null;
  }

  if (typeof payload !== "object") {
    return null;
  }

  const record = payload as Record<string, unknown>;

  for (const key of [
    "data",
    "Data",
    "result",
    "Result",
    "payload",
    "Payload",
    "dashboard",
    "Dashboard",
  ]) {
    const nestedRecord = unwrapDashboardPayload(record[key]);

    if (nestedRecord) {
      return nestedRecord;
    }
  }

  return record;
}

function getNumberField(
  record: Record<string, unknown>,
  ...keys: string[]
): number | null {
  for (const key of keys) {
    const value = toFiniteNumber(record[key]);

    if (value !== null) {
      return value;
    }
  }

  return null;
}

function getBooleanField(
  record: Record<string, unknown>,
  ...keys: string[]
): boolean | null {
  for (const key of keys) {
    const value = toBoolean(record[key]);

    if (value !== null) {
      return value;
    }
  }

  return null;
}

function normalizeDashboardPayload(
  payload: unknown,
): DashboardApiResponse | null {
  const record = unwrapDashboardPayload(payload);

  if (!record) {
    return null;
  }

  const accountBalance = getNumberField(
    record,
    "AccountBalance",
    "accountBalance",
  );
  const incomeLast7Days = getNumberField(
    record,
    "IncomeLast7Days",
    "incomeLast7Days",
  );
  const revenueLastMonth = getNumberField(
    record,
    "RevenueLastMonth",
    "revenueLastMonth",
  );
  const paymentsNext7Days = getNumberField(
    record,
    "PaymentsNext7Days",
    "paymentsNext7Days",
  );
  const cashGap7Days = getNumberField(record, "CashGap7Days", "cashGap7Days");
  const cashRunwayDays = getNumberField(
    record,
    "CashRunwayDays",
    "cashRunwayDays",
  );
  const grossMarginPercent = getNumberField(
    record,
    "GrossMarginPercent",
    "grossMarginPercent",
  );
  const netProfitLastMonth = getNumberField(
    record,
    "NetProfitLastMonth",
    "netProfitLastMonth",
  );
  const operatingExpensesLastMonth = getNumberField(
    record,
    "OperatingExpensesLastMonth",
    "operatingExpensesLastMonth",
  );
  const paymentsLast7Days = getNumberField(
    record,
    "PaymentsLast7Days",
    "paymentsLast7Days",
  );
  const planExecutionPercent = getNumberField(
    record,
    "PlanExecutionPercent",
    "planExecutionPercent",
  );
  const isPlanCoveredByBalance = getBooleanField(
    record,
    "IsPlanCoveredByBalance",
    "isPlanCoveredByBalance",
  );

  const hasAnyDashboardField =
    accountBalance !== null ||
    incomeLast7Days !== null ||
    revenueLastMonth !== null ||
    paymentsNext7Days !== null ||
    cashGap7Days !== null ||
    cashRunwayDays !== null ||
    grossMarginPercent !== null ||
    netProfitLastMonth !== null ||
    operatingExpensesLastMonth !== null ||
    paymentsLast7Days !== null ||
    planExecutionPercent !== null ||
    isPlanCoveredByBalance !== null;

  if (!hasAnyDashboardField) {
    return null;
  }

  return {
    AccountBalance: accountBalance ?? 0,
    IncomeLast7Days: incomeLast7Days ?? 0,
    RevenueLastMonth: revenueLastMonth ?? 0,
    PaymentsNext7Days: paymentsNext7Days ?? 0,
    CashGap7Days: cashGap7Days ?? 0,
    CashRunwayDays: cashRunwayDays ?? 0,
    GrossMarginPercent: grossMarginPercent ?? 0,
    NetProfitLastMonth: netProfitLastMonth ?? 0,
    OperatingExpensesLastMonth: operatingExpensesLastMonth ?? 0,
    PaymentsLast7Days: paymentsLast7Days ?? 0,
    PlanExecutionPercent: planExecutionPercent ?? 0,
    IsPlanCoveredByBalance: isPlanCoveredByBalance ?? false,
  };
}

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const headers: Record<string, string> = {
      Accept: "application/json, text/plain, */*",
      Authorization: `Bearer ${token}`,
    };

    const response = await fetch(`${process.env.URL_BACK}/finapi/Dashboard/Get`, {
      headers,
      cache: "no-store",
    });

    if (!response.ok) {
      const errorPayload = await safeParseJson(response);

      return NextResponse.json(
        errorPayload ?? {
          error: "Не удалось загрузить показатели рабочего стола",
        },
        { status: response.status },
      );
    }

    const rawPayload = await response.text();
    const payload = parsePayload(rawPayload);
    const normalizedPayload = normalizeDashboardPayload(payload);

    if (!normalizedPayload) {
      console.error("Unexpected dashboard payload:", payload);

      return NextResponse.json(
        { error: "Бекенд вернул некорректный формат dashboard-данных" },
        { status: 502 },
      );
    }

    return NextResponse.json(normalizedPayload);
  } catch (error) {
    console.error("API dashboard error:", error);

    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
