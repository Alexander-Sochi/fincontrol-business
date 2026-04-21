import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COOKIE_NAMES } from "@/lib/cookieNames";

export const dynamic = "force-dynamic";

type UnknownRecord = Record<string, unknown>;

interface DashboardApiResponse {
  dashboardDDS: {
    balance: {
      amount: number;
      status: string;
    };
    incomeLast7Days: {
      fact: number;
      plan: number;
      percent: number;
    };
    paymentsNext7Days: {
      amount: number;
      status: string;
    };
    cashGap: {
      status: number;
      reserveDays: number;
    };
  };
  dashboardPNL: {
    revenueMonth: {
      current: number;
      previous: number;
      percent: number;
    };
    grossMargin: {
      fact: number;
      plan: number;
      status: string;
    };
    netProfit: {
      fact: number;
      plan: number;
      percent: number;
    };
    operatingExpenses: {
      fact: number;
      plan: number;
      percent: number;
    };
  };
  dashboardBalance: UnknownRecord;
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

function toNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalizedValue = value.trim();
  return normalizedValue ? normalizedValue : null;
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
    const nestedRecord = unwrapDashboardPayload(payload[key]);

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
    const value = record[key];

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
    const value = toFiniteNumber(record[key]);

    if (value !== null) {
      return value;
    }
  }

  return null;
}

function getBooleanField(
  record: UnknownRecord | null,
  ...keys: string[]
): boolean | null {
  if (!record) {
    return null;
  }

  for (const key of keys) {
    const value = toBoolean(record[key]);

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
    const value = toNonEmptyString(record[key]);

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

function derivePlanValue(fact: number, percent: number | null) {
  if (percent === null || percent <= 0) {
    return 0;
  }

  return fact / (percent / 100);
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

  const revenueCurrent = getNumberField(revenueMonthRecord, "current", "Current");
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

  const hasAnyDashboardField =
    balanceAmount !== null ||
    balanceStatus !== null ||
    incomeFact !== null ||
    incomePlan !== null ||
    incomePercent !== null ||
    paymentsAmount !== null ||
    paymentsStatus !== null ||
    cashGapStatus !== null ||
    cashGapReserveDays !== null ||
    revenueCurrent !== null ||
    revenuePrevious !== null ||
    revenuePercent !== null ||
    grossMarginFact !== null ||
    grossMarginPlan !== null ||
    grossMarginStatus !== null ||
    netProfitFact !== null ||
    netProfitPlan !== null ||
    netProfitPercent !== null ||
    operatingExpensesFact !== null ||
    operatingExpensesPlan !== null ||
    operatingExpensesPercent !== null ||
    Object.keys(dashboardBalanceRecord).length > 0;

  if (!hasAnyDashboardField) {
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
        current: revenueCurrent ?? 0,
        previous: revenuePrevious ?? 0,
        percent: revenuePercent ?? 0,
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

function normalizeLegacyDashboardPayload(
  record: UnknownRecord,
): DashboardApiResponse | null {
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
    planExecutionPercent !== null ||
    isPlanCoveredByBalance !== null;

  if (!hasAnyDashboardField) {
    return null;
  }

  const normalizedIncomeFact = incomeLast7Days ?? 0;
  const normalizedIncomePercent = planExecutionPercent ?? 0;
  const normalizedIncomePlan = derivePlanValue(
    normalizedIncomeFact,
    normalizedIncomePercent,
  );

  return {
    dashboardDDS: {
      balance: {
        amount: accountBalance ?? 0,
        status:
          accountBalance !== null && accountBalance > 0 ? "Healthy" : "Warning",
      },
      incomeLast7Days: {
        fact: normalizedIncomeFact,
        plan: normalizedIncomePlan,
        percent: normalizedIncomePercent,
      },
      paymentsNext7Days: {
        amount: paymentsNext7Days ?? 0,
        status: isPlanCoveredByBalance ? "Covered" : "Uncovered",
      },
      cashGap: {
        status: cashGap7Days && cashGap7Days > 0 ? 1 : 0,
        reserveDays: cashRunwayDays ?? 0,
      },
    },
    dashboardPNL: {
      revenueMonth: {
        current: revenueLastMonth ?? 0,
        previous: 0,
        percent: 0,
      },
      grossMargin: {
        fact: grossMarginPercent ?? 0,
        plan: 0,
        status:
          grossMarginPercent !== null && grossMarginPercent > 0
            ? "Healthy"
            : "Warning",
      },
      netProfit: {
        fact: netProfitLastMonth ?? 0,
        plan: 0,
        percent: 0,
      },
      operatingExpenses: {
        fact: operatingExpensesLastMonth ?? 0,
        plan: 0,
        percent: 0,
      },
    },
    dashboardBalance: {},
  };
}

function normalizeDashboardPayload(
  payload: unknown,
): DashboardApiResponse | null {
  const record = unwrapDashboardPayload(payload);

  if (!record) {
    return null;
  }

  if (hasNestedDashboardShape(record)) {
    return normalizeNestedDashboardPayload(record);
  }

  return normalizeLegacyDashboardPayload(record);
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
      Accept: "application/json, text/plain, */*",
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

    const rawPayload = await response.text();
    const payload = parsePayload(rawPayload);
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
