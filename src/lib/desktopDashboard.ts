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
}

export interface DesktopDashboardResponse {
  eyebrow: string;
  title: string;
  subtitle: string;
  periodLabel: string;
  updatedLabel: string;
  sections: DesktopDashboardSection[];
}

export interface DashboardApiResponse {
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

const numberFormatter = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const percentFormatter = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const desktopDashboardStabilityPlaceholderSection: DesktopDashboardSection = {
  id: "stability",
  title: "Устойчивость — Баланс",
  description: "Показатели блока устойчивости будут подключены отдельно.",
  icon: "shield",
  tone: "amber",
  widgets: [
    {
      id: "receivables",
      type: "breakdown",
      title: "Дебиторка (мне должны)",
      value: "—",
      rows: [
        {
          label: "До 30 дней",
          value: "—",
        },
        {
          label: "Просрочена >30 дн",
          value: "—",
          tone: "rose",
        },
      ],
    },
    {
      id: "payables",
      type: "breakdown",
      title: "Кредиторка (я должен)",
      value: "—",
      rows: [
        {
          label: "До 30 дней",
          value: "—",
        },
        {
          label: "Просрочена",
          value: "—",
          tone: "emerald",
        },
      ],
    },
    {
      id: "capital-structure",
      type: "ratio",
      title: "Структура капитала",
      value: "— / —",
      hint: "собств. / заемный",
      segments: [
        {
          label: "собственный",
          percent: 0,
          tone: "emerald",
        },
        {
          label: "заемный",
          percent: 0,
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
  const accountBalance = toNumber(data.AccountBalance);
  const incomeLast7Days = toNumber(data.IncomeLast7Days);
  const revenueLastMonth = toNumber(data.RevenueLastMonth);
  const paymentsNext7Days = toNumber(data.PaymentsNext7Days);
  const cashGap7Days = toNumber(data.CashGap7Days);
  const cashRunwayDays = Math.max(0, Math.trunc(toNumber(data.CashRunwayDays)));
  const grossMarginPercent = toNumber(data.GrossMarginPercent);
  const netProfitLastMonth = toNumber(data.NetProfitLastMonth);
  const operatingExpensesLastMonth = toNumber(
    data.OperatingExpensesLastMonth,
  );
  const paymentsLast7Days = toNumber(data.PaymentsLast7Days);
  const hasCashGap = cashGap7Days > 0;
  const balanceCoverageStatus: DesktopDashboardStatus =
    data.IsPlanCoveredByBalance
      ? {
          label: "покрыто остатком",
          tone: "emerald",
        }
      : {
          label: "остатка не хватает",
          tone: "rose",
        };

  return {
    eyebrow: "Рабочий стол",
    title: "Финансовый пульс",
    subtitle:
      "Ключевые показатели по остаткам, поступлениям, выплатам и прибыли на одном экране.",
    periodLabel: getPreviousMonthLabel(now),
    updatedLabel: getUpdatedLabel(now),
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
            value: formatCurrency(accountBalance),
            valueTone: getSignedTone(accountBalance, "emerald"),
            status: getBalanceStatus(accountBalance),
          },
          {
            id: "income-last-7-days",
            type: "metric",
            title: "Поступило за 7 дней",
            value: formatCurrency(incomeLast7Days),
            valueTone: getSignedTone(incomeLast7Days, "emerald"),
          },
          {
            id: "payments-next-7-days",
            type: "metric",
            title: "Выплаты ближ. 7 дней",
            value: formatCurrency(paymentsNext7Days),
            valueTone: getAmountTone(paymentsNext7Days, "amber"),
            hint: `за 7 дней выплачено ${formatCurrency(paymentsLast7Days)}`,
            status: balanceCoverageStatus,
          },
          {
            id: "cash-gap",
            type: "metric",
            title: "Кассовый разрыв",
            value: hasCashGap ? formatCurrency(cashGap7Days) : "Нет",
            valueTone: hasCashGap ? "rose" : "emerald",
            hint: `запас ${formatDays(cashRunwayDays)}`,
          },
        ],
      },
      {
        id: "profitability",
        title: "Зарабатываю ли я — ОПиУ",
        description:
          "Выручка, маржа, чистая прибыль и операционные расходы за последний календарный месяц.",
        icon: "trending-up",
        tone: "blue",
        widgets: [
          {
            id: "monthly-revenue",
            type: "metric",
            title: "Выручка (месяц)",
            value: formatCurrency(revenueLastMonth),
            valueTone: getSignedTone(revenueLastMonth, "blue"),
          },
          {
            id: "gross-margin",
            type: "metric",
            title: "Валовая маржа",
            value: formatPercent(grossMarginPercent),
            valueTone: getSignedTone(grossMarginPercent, "emerald"),
          },
          {
            id: "net-profit",
            type: "metric",
            title: "Чистая прибыль за месяц",
            value: formatCurrency(netProfitLastMonth),
            valueTone: getSignedTone(netProfitLastMonth, "emerald"),
            status: getNetProfitStatus(netProfitLastMonth),
          },
          {
            id: "operating-expenses",
            type: "metric",
            title: "Операционные расходы",
            value: formatCurrency(operatingExpensesLastMonth),
            valueTone: getAmountTone(operatingExpensesLastMonth, "amber"),
          },
        ],
      },
      desktopDashboardStabilityPlaceholderSection,
    ],
  };
}

function formatCurrency(value: number) {
  return `₽ ${numberFormatter.format(toNumber(value))}`;
}

function formatPercent(value: number) {
  return `${percentFormatter.format(toNumber(value))}%`;
}

function formatDays(value: number) {
  const days = Math.max(0, Math.trunc(toNumber(value)));

  if (days >= 999) {
    return "999+ дн.";
  }

  return `${days} дн.`;
}

function getPreviousMonthLabel(date: Date) {
  const previousMonth = new Date(date.getFullYear(), date.getMonth() - 1, 1);
  const label = new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
  }).format(previousMonth);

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

function getBalanceStatus(value: number): DesktopDashboardStatus {
  if (value > 0) {
    return {
      label: "норма",
      tone: "emerald",
    };
  }

  return {
    label: "требует внимания",
    tone: "rose",
  };
}

function getNetProfitStatus(value: number): DesktopDashboardStatus {
  if (value > 0) {
    return {
      label: "прибыль",
      tone: "emerald",
    };
  }

  if (value < 0) {
    return {
      label: "убыток",
      tone: "rose",
    };
  }

  return {
    label: "точка безубыточности",
    tone: "amber",
  };
}

function getSignedTone(
  value: number,
  positiveTone: DesktopDashboardTone,
): DesktopDashboardTone {
  if (value > 0) {
    return positiveTone;
  }

  if (value < 0) {
    return "rose";
  }

  return "slate";
}

function getAmountTone(
  value: number,
  positiveTone: DesktopDashboardTone,
): DesktopDashboardTone {
  if (value > 0) {
    return positiveTone;
  }

  return "slate";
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
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : 0;
}
