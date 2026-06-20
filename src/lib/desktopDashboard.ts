export type DesktopDashboardTone =
  | "slate"
  | "blue"
  | "emerald"
  | "amber"
  | "rose";

export type DesktopDashboardIconKey =
  | "wallet"
  | "trending-up"
  | "shield"
  | "bar-chart"
  | "activity"
  | "landmark";

export interface DesktopDashboardStatus {
  label: string;
  tone: DesktopDashboardTone;
}

export interface DesktopDashboardProgress {
  percent: number;
  tone: DesktopDashboardTone;
}

export interface DesktopDashboardBreakdownRow {
  label: string;
  value: string;
  tone?: DesktopDashboardTone;
}

export interface DesktopDashboardRatioSegment {
  label: string;
  percent: number;
  tone: DesktopDashboardTone;
}

interface DesktopDashboardWidgetBase {
  id: string;
  title: string;
  value: string;
  valueTone?: DesktopDashboardTone;
  hint?: string;
  status?: DesktopDashboardStatus;
}

export interface DesktopDashboardMetricWidget
  extends DesktopDashboardWidgetBase {
  type: "metric";
}

export interface DesktopDashboardProgressWidget
  extends DesktopDashboardWidgetBase {
  type: "progress";
  progress: DesktopDashboardProgress;
}

export interface DesktopDashboardBreakdownWidget
  extends DesktopDashboardWidgetBase {
  type: "breakdown";
  rows: DesktopDashboardBreakdownRow[];
}

export interface DesktopDashboardRatioWidget
  extends DesktopDashboardWidgetBase {
  type: "ratio";
  segments: DesktopDashboardRatioSegment[];
}

export type DesktopDashboardWidget =
  | DesktopDashboardMetricWidget
  | DesktopDashboardProgressWidget
  | DesktopDashboardBreakdownWidget
  | DesktopDashboardRatioWidget;

export interface DesktopDashboardSection {
  id: string;
  title: string;
  description: string;
  icon: DesktopDashboardIconKey;
  tone: DesktopDashboardTone;
  widgets: DesktopDashboardWidget[];
  isBlurred?: boolean;
  overlayTitle?: string;
  overlayDescription?: string;
}

export interface DesktopDashboardPerformanceItem {
  id: string;
  label: string;
  period: string;
  fact: number;
  plan: number;
  percent: number;
  tone: DesktopDashboardTone;
  lowerIsBetter?: boolean;
}

export interface DesktopDashboardOverview {
  revenue: {
    current: number;
    previous: number;
    changePercent: number;
  };
  liquidity: {
    balance: number;
    payments: number;
    covered: number;
    shortfall: number;
    coveragePercent: number;
  };
  performance: DesktopDashboardPerformanceItem[];
}

export interface DesktopDashboardResponse {
  eyebrow: string;
  title: string;
  subtitle: string;
  periodLabel: string;
  updatedLabel: string;
  overview: DesktopDashboardOverview;
  sections: DesktopDashboardSection[];
}

export interface DashboardApiResponse {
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
  dashboardBalance: Record<string, unknown>;
}

const currencyFormatter = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const desktopDashboardStabilityPlaceholderSection: DesktopDashboardSection = {
  id: "stability",
  title: "Устойчивость — Баланс",
  description:
    "Скоро здесь появятся показатели по дебиторке, кредиторке и структуре капитала.",
  icon: "shield",
  tone: "amber",
  isBlurred: true,
  overlayTitle: "Блок в разработке",
  overlayDescription:
    "Подключаем данные по устойчивости баланса. Скоро здесь появятся реальные показатели.",
  widgets: [
    {
      id: "receivables",
      type: "breakdown",
      title: "Дебиторка (мне должны)",
      value: "₽ 670 000",
      rows: [
        {
          label: "До 30 дней",
          value: "₽ 510 000",
        },
        {
          label: "Просрочена >30 дн",
          value: "₽ 160 000",
          tone: "rose",
        },
      ],
    },
    {
      id: "payables",
      type: "breakdown",
      title: "Кредиторка (я должен)",
      value: "₽ 380 000",
      rows: [
        {
          label: "До 30 дней",
          value: "₽ 380 000",
        },
        {
          label: "Просрочена",
          value: "нет",
          tone: "emerald",
        },
      ],
    },
    {
      id: "capital-structure",
      type: "ratio",
      title: "Структура капитала",
      value: "62% / 38%",
      hint: "собств. / заемный",
      segments: [
        {
          label: "собственный",
          percent: 62,
          tone: "emerald",
        },
        {
          label: "заемный",
          percent: 38,
          tone: "amber",
        },
      ],
    },
  ],
};

export async function getDesktopDashboard(): Promise<DesktopDashboardResponse> {
  const response = await fetch("/api/dashboard", {
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "Нужна авторизация, чтобы загрузить показатели рабочего стола.",
      );
    }

    throw new Error(
      "Не удалось загрузить показатели рабочего стола. Попробуйте обновить страницу.",
    );
  }

  const data = (await response.json()) as DashboardApiResponse;
  return buildDesktopDashboard(data);
}

export function buildDesktopDashboard(
  data: DashboardApiResponse,
  now = new Date(),
): DesktopDashboardResponse {
  const balanceAmount = toNumber(data.dashboardDDS.balance.amount);
  const incomeFact = toNumber(data.dashboardDDS.incomeLast7Days.fact);
  const incomePlan = toNumber(data.dashboardDDS.incomeLast7Days.plan);
  const incomePercent = toNumber(data.dashboardDDS.incomeLast7Days.percent);
  const paymentsAmount = toNumber(data.dashboardDDS.paymentsNext7Days.amount);
  const cashGapStatus = Math.max(
    0,
    Math.trunc(toNumber(data.dashboardDDS.cashGap.status)),
  );
  const cashGapReserveDays = Math.max(
    0,
    Math.trunc(toNumber(data.dashboardDDS.cashGap.reserveDays)),
  );

  const revenueCurrent = toNumber(data.dashboardPNL.revenueMonth.current);
  const revenuePrevious = toNumber(data.dashboardPNL.revenueMonth.previous);
  const revenuePercent = toNumber(data.dashboardPNL.revenueMonth.percent);
  const grossMarginFact = toNumber(data.dashboardPNL.grossMargin.fact);
  const grossMarginPlan = toNumber(data.dashboardPNL.grossMargin.plan);
  const netProfitFact = toNumber(data.dashboardPNL.netProfit.fact);
  const netProfitPlan = toNumber(data.dashboardPNL.netProfit.plan);
  const netProfitPercent = toNumber(data.dashboardPNL.netProfit.percent);
  const operatingExpensesFact = toNumber(
    data.dashboardPNL.operatingExpenses.fact,
  );
  const operatingExpensesPlan = toNumber(
    data.dashboardPNL.operatingExpenses.plan,
  );
  const operatingExpensesPercent = toNumber(
    data.dashboardPNL.operatingExpenses.percent,
  );

  return {
    eyebrow: "Рабочий стол",
    title: "Финансовый пульс",
    subtitle:
      "Ключевые показатели по остаткам, поступлениям, выплатам и прибыли на одном экране.",
    periodLabel: getCurrentMonthLabel(now),
    updatedLabel: getUpdatedLabel(now),
    overview: {
      revenue: {
        current: revenueCurrent,
        previous: revenuePrevious,
        changePercent: revenuePercent,
      },
      liquidity: buildLiquidityOverview(balanceAmount, paymentsAmount),
      performance: [
        buildPerformanceItem({
          id: "income",
          label: "Поступления",
          period: "7 дней",
          fact: incomeFact,
          plan: incomePlan,
          tone: "blue",
        }),
        buildPerformanceItem({
          id: "net-profit",
          label: "Чистая прибыль",
          period: "месяц",
          fact: netProfitFact,
          plan: netProfitPlan,
          tone: "emerald",
        }),
        buildPerformanceItem({
          id: "operating-expenses",
          label: "Опер. расходы",
          period: "месяц",
          fact: operatingExpensesFact,
          plan: operatingExpensesPlan,
          tone:
            operatingExpensesFact > operatingExpensesPlan ? "rose" : "amber",
          lowerIsBetter: true,
        }),
      ],
    },
    sections: [
      {
        id: "cash-now",
        title: "Деньги сейчас — ДДС",
        description:
          "Остатки, поступления, выплаты и кассовый разрыв на горизонте ближайших дней.",
        icon: "wallet",
        tone: "emerald",
        widgets: [
          {
            id: "accounts-balance",
            type: "metric",
            title: "Остаток на счетах",
            value: formatCurrency(balanceAmount),
            status: getBalanceStatus(
              data.dashboardDDS.balance.status,
              balanceAmount,
            ),
          },
          {
            id: "income-last-7-days",
            type: "progress",
            title: "Поступило за 7 дней",
            value: formatCurrency(incomeFact),
            hint: formatPlanHint(
              "план",
              formatCurrency(incomePlan),
              incomePercent,
            ),
            progress: {
              percent: clampPercent(incomePercent),
              tone: getIncomeProgressTone(incomePercent),
            },
          },
          {
            id: "payments-next-7-days",
            type: "metric",
            title: "Выплаты ближ. 7 дней",
            value: formatCurrency(paymentsAmount),
            status: getCoverageStatus(
              data.dashboardDDS.paymentsNext7Days.status,
              paymentsAmount,
            ),
          },
          {
            id: "cash-gap",
            type: "metric",
            title: "Кассовый разрыв",
            value: getCashGapLabel(cashGapStatus),
            valueTone: cashGapStatus > 0 ? "rose" : "emerald",
            hint: `запас ${formatDays(cashGapReserveDays)}`,
          },
        ],
      },
      {
        id: "profitability",
        title: "Зарабатываю ли я — ОПиУ",
        description:
          "Выручка, маржа, чистая прибыль и операционные расходы за текущий месяц.",
        icon: "trending-up",
        tone: "blue",
        widgets: [
          {
            id: "monthly-revenue",
            type: "metric",
            title: "Выручка (месяц)",
            value: formatCurrency(revenueCurrent),
            hint: `прошлый ${formatCurrency(revenuePrevious)}`,
            status: getRevenueTrendStatus(
              revenuePercent,
              revenueCurrent,
              revenuePrevious,
            ),
          },
          {
            id: "gross-margin",
            type: "metric",
            title: "Валовая маржа",
            value: formatPercent(grossMarginFact),
            hint: `план ${formatPercent(grossMarginPlan)}`,
            status: getGrossMarginStatus(
              data.dashboardPNL.grossMargin.status,
              grossMarginFact,
              grossMarginPlan,
            ),
          },
          {
            id: "net-profit",
            type: "progress",
            title: "Чистая прибыль",
            value: formatCurrency(netProfitFact),
            hint: formatPlanHint(
              "план",
              formatCurrency(netProfitPlan),
              netProfitPercent,
            ),
            progress: {
              percent: clampPercent(netProfitPercent),
              tone: getNetProfitProgressTone(netProfitPercent),
            },
          },
          {
            id: "operating-expenses",
            type: "metric",
            title: "Операционные расходы",
            value: formatCurrency(operatingExpensesFact),
            hint: `план ${formatCurrency(operatingExpensesPlan)}`,
            status: getOperatingExpensesStatus(
              operatingExpensesPercent,
              operatingExpensesFact,
              operatingExpensesPlan,
            ),
          },
        ],
      },
      desktopDashboardStabilityPlaceholderSection,
    ],
  };
}

function buildLiquidityOverview(balance: number, payments: number) {
  const availableBalance = Math.max(0, toNumber(balance));
  const upcomingPayments = Math.max(0, toNumber(payments));
  const covered = Math.min(availableBalance, upcomingPayments);
  const shortfall = Math.max(upcomingPayments - availableBalance, 0);
  const coveragePercent =
    upcomingPayments > 0
      ? Math.min(100, (availableBalance / upcomingPayments) * 100)
      : 100;

  return {
    balance: toNumber(balance),
    payments: upcomingPayments,
    covered,
    shortfall,
    coveragePercent,
  };
}

function buildPerformanceItem({
  id,
  label,
  period,
  fact,
  plan,
  tone,
  lowerIsBetter,
}: Omit<DesktopDashboardPerformanceItem, "percent">) {
  const normalizedFact = toNumber(fact);
  const normalizedPlan = toNumber(plan);
  const percent =
    normalizedPlan > 0 ? (normalizedFact / normalizedPlan) * 100 : 0;

  return {
    id,
    label,
    period,
    fact: normalizedFact,
    plan: normalizedPlan,
    percent,
    tone,
    lowerIsBetter,
  };
}

function formatCurrency(value: number) {
  return `₽ ${currencyFormatter.format(toNumber(value))}`;
}

function formatPercent(value: number) {
  return `${percentFormatter.format(toNumber(value))}%`;
}

function formatSignedPercent(value: number) {
  const normalizedValue = toNumber(value);
  const formattedValue = percentFormatter.format(Math.abs(normalizedValue));

  if (normalizedValue > 0) {
    return `+${formattedValue}%`;
  }

  if (normalizedValue < 0) {
    return `-${formattedValue}%`;
  }

  return `${formattedValue}%`;
}

function formatPlanHint(label: string, value: string, percent: number) {
  return `${label} ${value} · ${formatPercent(percent)}`;
}

function formatDays(value: number) {
  const days = Math.max(0, Math.trunc(toNumber(value)));

  if (days >= 999) {
    return "999+ дней";
  }

  return `${days} ${getDayWord(days)}`;
}

function getCurrentMonthLabel(date: Date) {
  const label = new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
  }).format(date);

  return capitalize(label);
}

function getUpdatedLabel(date: Date) {
  if (isSameCalendarDay(date, new Date())) {
    return "обновлено сегодня";
  }

  const label = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

  return `обновлено ${label}`;
}

function getBalanceStatus(
  rawStatus: string,
  value: number,
): DesktopDashboardStatus {
  const normalizedStatus = normalizeStatus(rawStatus);

  if (normalizedStatus === "healthy") {
    return {
      label: "норма",
      tone: "emerald",
    };
  }

  if (normalizedStatus === "warning") {
    return {
      label: "требует внимания",
      tone: "amber",
    };
  }

  if (["critical", "risk", "unhealthy", "bad"].includes(normalizedStatus)) {
    return {
      label: "риск",
      tone: "rose",
    };
  }

  if (value > 0) {
    return {
      label: "норма",
      tone: "emerald",
    };
  }

  if (value < 0) {
    return {
      label: "отрицательный остаток",
      tone: "rose",
    };
  }

  return {
    label: "на контроле",
    tone: "slate",
  };
}

function getCoverageStatus(
  rawStatus: string,
  amount: number,
): DesktopDashboardStatus {
  const normalizedStatus = normalizeStatus(rawStatus);

  if (normalizedStatus === "covered") {
    return {
      label: "покрыто остатком",
      tone: "emerald",
    };
  }

  if (["partial", "warning"].includes(normalizedStatus)) {
    return {
      label: "покрыто частично",
      tone: "amber",
    };
  }

  if (["uncovered", "critical", "risk"].includes(normalizedStatus)) {
    return {
      label: "не покрыто",
      tone: "rose",
    };
  }

  if (amount <= 0) {
    return {
      label: "выплат пока нет",
      tone: "slate",
    };
  }

  return {
    label: "статус уточняется",
    tone: "slate",
  };
}

function getCashGapLabel(status: number) {
  return status > 0 ? "Есть риск" : "Нет";
}

function getRevenueTrendStatus(
  percent: number,
  current: number,
  previous: number,
): DesktopDashboardStatus {
  if (current === 0 && previous === 0) {
    return {
      label: "нет данных",
      tone: "slate",
    };
  }

  if (percent > 0) {
    return {
      label: `${formatSignedPercent(percent)} к прошлому месяцу`,
      tone: "emerald",
    };
  }

  if (percent < 0) {
    return {
      label: `${formatSignedPercent(percent)} к прошлому месяцу`,
      tone: "rose",
    };
  }

  return {
    label: "без изменений к прошлому месяцу",
    tone: "slate",
  };
}

function getGrossMarginStatus(
  rawStatus: string,
  fact: number,
  plan: number,
): DesktopDashboardStatus {
  const normalizedStatus = normalizeStatus(rawStatus);

  if (normalizedStatus === "healthy") {
    return {
      label: "выше плана",
      tone: "emerald",
    };
  }

  if (normalizedStatus === "warning") {
    return {
      label: fact === 0 && plan === 0 ? "нет данных" : "ниже плана",
      tone: fact === 0 && plan === 0 ? "slate" : "amber",
    };
  }

  if (["critical", "risk", "unhealthy"].includes(normalizedStatus)) {
    return {
      label: "критично",
      tone: "rose",
    };
  }

  if (fact === 0 && plan === 0) {
    return {
      label: "нет данных",
      tone: "slate",
    };
  }

  if (fact >= plan) {
    return {
      label: "выше плана",
      tone: "emerald",
    };
  }

  return {
    label: "ниже плана",
    tone: "amber",
  };
}

function getOperatingExpensesStatus(
  percent: number,
  fact: number,
  plan: number,
): DesktopDashboardStatus {
  if (fact === 0 && plan === 0) {
    return {
      label: "нет данных",
      tone: "slate",
    };
  }

  if (percent > 0) {
    return {
      label: `${formatSignedPercent(percent)} к плану`,
      tone: "rose",
    };
  }

  if (percent < 0) {
    return {
      label: `${formatSignedPercent(percent)} к плану`,
      tone: "emerald",
    };
  }

  return {
    label: plan > 0 ? "по плану" : "по факту",
    tone: "slate",
  };
}

function getIncomeProgressTone(percent: number): DesktopDashboardTone {
  const normalizedPercent = clampPercent(percent);

  if (normalizedPercent >= 80) {
    return "emerald";
  }

  if (normalizedPercent > 0) {
    return "amber";
  }

  return "slate";
}

function getNetProfitProgressTone(percent: number): DesktopDashboardTone {
  const normalizedPercent = clampPercent(percent);

  if (normalizedPercent >= 100) {
    return "emerald";
  }

  if (normalizedPercent > 0) {
    return "amber";
  }

  return "slate";
}

function normalizeStatus(value: string) {
  return value.trim().toLowerCase();
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, toNumber(value)));
}

function getDayWord(value: number) {
  const remainder10 = value % 10;
  const remainder100 = value % 100;

  if (remainder10 === 1 && remainder100 !== 11) {
    return "день";
  }

  if (
    remainder10 >= 2 &&
    remainder10 <= 4 &&
    !(remainder100 >= 12 && remainder100 <= 14)
  ) {
    return "дня";
  }

  return "дней";
}

function capitalize(value: string) {
  if (!value) {
    return value;
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function isSameCalendarDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function toNumber(value: number) {
  const parsedValue = Number(value);

  return Number.isFinite(parsedValue) ? parsedValue : 0;
}
