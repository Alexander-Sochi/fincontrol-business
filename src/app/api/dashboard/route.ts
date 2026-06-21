import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";
import type { DashboardApiResponse } from "@/lib/desktopDashboard";

export const dynamic = "force-dynamic";

type UnknownRecord = Record<string, unknown>;

async function safeParseJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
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

function toNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalizedValue = value.trim();
  return normalizedValue ? normalizedValue : null;
}

function getFieldValue(record: UnknownRecord, key: string) {
  if (Object.prototype.hasOwnProperty.call(record, key)) {
    return record[key];
  }

  const normalizedKey = key.toLowerCase();
  const matchingKey = Object.keys(record).find(
    (candidate) => candidate.toLowerCase() === normalizedKey,
  );

  return matchingKey ? record[matchingKey] : undefined;
}

function unwrapDashboardPayload(payload: unknown): UnknownRecord | null {
  if (!payload) {
    return null;
  }

  if (Array.isArray(payload)) {
    return payload.length === 1 ? unwrapDashboardPayload(payload[0]) : null;
  }

  if (!isRecord(payload)) {
    return null;
  }

  for (const key of ["data", "result", "payload", "dashboard"]) {
    const nestedRecord = unwrapDashboardPayload(getFieldValue(payload, key));

    if (nestedRecord) {
      return nestedRecord;
    }
  }

  return payload;
}

function getRecord(record: UnknownRecord | null, ...keys: string[]) {
  if (!record) {
    return null;
  }

  for (const key of keys) {
    const value = getFieldValue(record, key);

    if (isRecord(value)) {
      return value;
    }
  }

  return null;
}

function getNumberField(
  record: UnknownRecord | null,
  ...keys: string[]
): number | null {
  if (!record) {
    return null;
  }

  for (const key of keys) {
    const value = toFiniteNumber(getFieldValue(record, key));

    if (value !== null) {
      return value;
    }
  }

  return null;
}

function getStringField(
  record: UnknownRecord | null,
  ...keys: string[]
): string | null {
  if (!record) {
    return null;
  }

  for (const key of keys) {
    const value = toNonEmptyString(getFieldValue(record, key));

    if (value !== null) {
      return value;
    }
  }

  return null;
}

function hasNestedDashboardShape(record: UnknownRecord) {
  return Boolean(
    getRecord(record, "dashboardDDS", "DashboardDDS") ||
      getRecord(record, "dashboardPNL", "DashboardPNL") ||
      getRecord(record, "dashboardBalance", "DashboardBalance"),
  );
}

function normalizeNestedDashboardPayload(
  record: UnknownRecord,
): DashboardApiResponse | null {
  const dashboardDDSRecord =
    getRecord(record, "dashboardDDS", "DashboardDDS") ?? {};
  const dashboardPNLRecord =
    getRecord(record, "dashboardPNL", "DashboardPNL") ?? {};
  const dashboardBalanceRecord =
    getRecord(record, "dashboardBalance", "DashboardBalance") ?? {};

  const balanceRecord = getRecord(dashboardDDSRecord, "balance", "Balance");
  const incomeLast7DaysRecord = getRecord(
    dashboardDDSRecord,
    "incomeLast7Days",
    "IncomeLast7Days",
  );
  const paymentsNext7DaysRecord = getRecord(
    dashboardDDSRecord,
    "paymentsNext7Days",
    "PaymentsNext7Days",
  );
  const cashGapRecord = getRecord(dashboardDDSRecord, "cashGap", "CashGap");

  const revenueMonthRecord = getRecord(
    dashboardPNLRecord,
    "revenueMonth",
    "RevenueMonth",
  );
  const grossMarginRecord = getRecord(
    dashboardPNLRecord,
    "grossMargin",
    "GrossMargin",
  );
  const netProfitRecord = getRecord(
    dashboardPNLRecord,
    "netProfit",
    "NetProfit",
  );
  const operatingExpensesRecord = getRecord(
    dashboardPNLRecord,
    "operatingExpenses",
    "OperatingExpenses",
  );

  const balanceAmount = getNumberField(balanceRecord, "amount", "Amount");
  const balanceStatus = getStringField(balanceRecord, "status", "Status");

  const incomeFact = getNumberField(incomeLast7DaysRecord, "fact", "Fact");
  const incomePlan = getNumberField(incomeLast7DaysRecord, "plan", "Plan");
  const incomePercent = getNumberField(
    incomeLast7DaysRecord,
    "percent",
    "Percent",
  );

  const paymentsAmount = getNumberField(
    paymentsNext7DaysRecord,
    "amount",
    "Amount",
  );
  const paymentsStatus = getStringField(
    paymentsNext7DaysRecord,
    "status",
    "Status",
  );

  const cashGapStatus = getNumberField(cashGapRecord, "status", "Status");
  const cashGapReserveDays = getNumberField(
    cashGapRecord,
    "reserveDays",
    "ReserveDays",
  );

  const revenueCurrent = getNumberField(
    revenueMonthRecord,
    "current",
    "Current",
  );
  const revenuePrevious = getNumberField(
    revenueMonthRecord,
    "previous",
    "Previous",
  );
  const revenuePercent = getNumberField(
    revenueMonthRecord,
    "percent",
    "Percent",
  );

  const grossMarginFact = getNumberField(grossMarginRecord, "fact", "Fact");
  const grossMarginPlan = getNumberField(grossMarginRecord, "plan", "Plan");
  const grossMarginStatus = getStringField(
    grossMarginRecord,
    "status",
    "Status",
  );

  const netProfitFact = getNumberField(netProfitRecord, "fact", "Fact");
  const netProfitPlan = getNumberField(netProfitRecord, "plan", "Plan");
  const netProfitPercent = getNumberField(
    netProfitRecord,
    "percent",
    "Percent",
  );

  const operatingExpensesFact = getNumberField(
    operatingExpensesRecord,
    "fact",
    "Fact",
  );
  const operatingExpensesPlan = getNumberField(
    operatingExpensesRecord,
    "plan",
    "Plan",
  );
  const operatingExpensesPercent = getNumberField(
    operatingExpensesRecord,
    "percent",
    "Percent",
  );

  if (
    revenueCurrent === null ||
    revenuePrevious === null ||
    revenuePercent === null
  ) {
    return null;
  }

  return {
    dashboardDDS: {
      balance: {
        amount: balanceAmount ?? 0,
        status: balanceStatus ?? "",
      },
      incomeLast7Days: {
        fact: incomeFact ?? 0,
        plan: incomePlan ?? 0,
        percent: incomePercent ?? 0,
      },
      paymentsNext7Days: {
        amount: paymentsAmount ?? 0,
        status: paymentsStatus ?? "",
      },
      cashGap: {
        status: Math.trunc(cashGapStatus ?? 0),
        reserveDays: cashGapReserveDays ?? 0,
      },
    },
    dashboardPNL: {
      revenueMonth: {
        current: revenueCurrent,
        previous: revenuePrevious,
        percent: revenuePercent,
      },
      grossMargin: {
        fact: grossMarginFact ?? 0,
        plan: grossMarginPlan ?? 0,
        status: grossMarginStatus ?? "",
      },
      netProfit: {
        fact: netProfitFact ?? 0,
        plan: netProfitPlan ?? 0,
        percent: netProfitPercent ?? 0,
      },
      operatingExpenses: {
        fact: operatingExpensesFact ?? 0,
        plan: operatingExpensesPlan ?? 0,
        percent: operatingExpensesPercent ?? 0,
      },
    },
    dashboardBalance: dashboardBalanceRecord,
  };
}

function normalizeDashboardPayload(
  payload: unknown,
): DashboardApiResponse | null {
  const record = unwrapDashboardPayload(payload);

  if (!record) {
    return null;
  }

  if (!hasNestedDashboardShape(record)) {
    return null;
  }

  return normalizeNestedDashboardPayload(record);
}

export async function GET() {
  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const backendBaseUrl = process.env.URL_BACK?.trim();

    if (!backendBaseUrl) {
      return NextResponse.json(
        { error: "Не задан адрес бэкенда для dashboard" },
        { status: 500 },
      );
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };

    const response = await fetch(
      `${backendBaseUrl.replace(/\/+$/, "")}/finapi/Dashboard/Get`,
      {
        headers,
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const errorPayload = await safeParseJson(response);

      return NextResponse.json(
        errorPayload ?? {
          error: "Не удалось загрузить показатели рабочего стола",
        },
        { status: response.status },
      );
    }

    const payload = await safeParseJson(response);
    const normalizedPayload = normalizeDashboardPayload(payload);

    if (!normalizedPayload) {
      console.error("Unexpected dashboard payload:", payload);

      return NextResponse.json(
        { error: "Бэкенд вернул некорректный формат dashboard-данных" },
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
