import type {
  PreparedAiContext,
  ProfitAndLossChatContextRequest,
  ProfitAndLossReportMethod,
} from "@/lib/ai/types";
import {
  getProfitAndLossMethodLabel,
  normalizeJournalProfitAndLossPayload,
  normalizeOzonProfitAndLossPayload,
  normalizeWildberriesProfitAndLossPayload,
  type CategoryData,
  type PnLReportData,
  type ProfitAndLossRow,
} from "@/lib/profitAndLoss";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";

type FlatCategory = {
  name: string;
  path: string;
  amount: number;
};

const monthFormatter = new Intl.DateTimeFormat("ru-RU", {
  month: "short",
  year: "numeric",
});

const periodFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatMonthLabel(value: string) {
  const parsed = new Date(`${value}-01T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return monthFormatter.format(parsed);
}

function formatPeriodLabel(dateFrom: string, dateTo: string) {
  const start = new Date(`${dateFrom}T00:00:00`);
  const end = new Date(`${dateTo}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${dateFrom} - ${dateTo}`;
  }

  return periodFormatter.formatRange(start, end);
}

function flattenCategories(
  categories: CategoryData[] | undefined,
  trail: string[] = [],
): FlatCategory[] {
  if (!Array.isArray(categories) || categories.length === 0) {
    return [];
  }

  return categories.flatMap((category) => {
    const nextTrail = [...trail, category.CategoryName].filter(Boolean);
    const current: FlatCategory = {
      name: category.CategoryName,
      path: nextTrail.join(" > "),
      amount: category.PaymentSum,
    };

    return [current, ...flattenCategories(category.SubCategories, nextTrail)];
  });
}

function getTopCategories(categories: CategoryData[] | undefined, limit = 8) {
  return flattenCategories(categories)
    .filter((category) => category.amount !== 0)
    .sort((left, right) => Math.abs(right.amount) - Math.abs(left.amount))
    .slice(0, limit);
}

function roundMetric(value: number) {
  return Number(value.toFixed(2));
}

function buildNotableSignals(
  monthlyReports: ProfitAndLossRow[],
  total: PnLReportData,
  reportMethod: ProfitAndLossReportMethod,
) {
  const signals: string[] = [];
  const ordered = [...monthlyReports].sort((left, right) =>
    left.JournalPnLDate.localeCompare(right.JournalPnLDate),
  );

  if (ordered.length >= 2) {
    const current = ordered[ordered.length - 1].JournalPnLReport;
    const previous = ordered[ordered.length - 2].JournalPnLReport;

    const monthChanges = [
      {
        label: "выручка",
        current: current.IncomeSum,
        previous: previous.IncomeSum,
      },
      {
        label: "чистая прибыль",
        current: current.NetProfitSum,
        previous: previous.NetProfitSum,
      },
      {
        label: "прямые расходы",
        current: current.DirectExpensesSum,
        previous: previous.DirectExpensesSum,
      },
    ];

    for (const metric of monthChanges) {
      if (metric.previous === 0) {
        continue;
      }

      const deltaPercent =
        ((metric.current - metric.previous) / metric.previous) * 100;

      if (Math.abs(deltaPercent) >= 10) {
        const direction = deltaPercent > 0 ? "выросла" : "снизилась";
        signals.push(
          `${metric.label} ${direction} на ${roundMetric(Math.abs(deltaPercent))}% по сравнению с предыдущим месяцем.`,
        );
      }
    }
  }

  if (total.NetProfitMargin < 0) {
    signals.push(
      "Чистая маржа отрицательная по выбранному периоду, стоит отдельно проверить структуру постоянных расходов.",
    );
  }

  if (total.DirectExpensesSum > total.IncomeSum && total.IncomeSum > 0) {
    signals.push(
      "Сумма прямых расходов выше выручки, это давит на валовую прибыль и требует проверки себестоимости по статьям.",
    );
  }

  if (total.OperatingProfitSum < 0 && total.IndirectExpenseSum > 0) {
    signals.push(
      "Операционная прибыль отрицательная, часть давления формируют косвенные расходы за период.",
    );
  }

  signals.push(
    `Контекст собран только по ОПиУ (${getProfitAndLossMethodLabel(reportMethod)}), без ДДС, баланса и загрузки документов.`,
  );

  return signals.slice(0, 5);
}

async function fetchProfitAndLossData({
  token,
  dateFrom,
  dateTo,
  reportMethod,
}: {
  token: string;
  dateFrom: string;
  dateTo: string;
  reportMethod: ProfitAndLossReportMethod;
}) {
  const isWildberries = reportMethod === "wildberries";
  const isOzon = reportMethod === "ozon";
  const backendBaseUrl = getReportBackendBaseUrl();
  const endpoint =
    isWildberries || isOzon
      ? `${backendBaseUrl}/finapi/${
          isOzon ? "IncomeStatementOzon" : "IncomeStatement"
        }/GetDate?dateFrom=${dateFrom}&dateTo=${dateTo}`
      : `${backendBaseUrl}/finapi/JournalPnL/${
          reportMethod === "cash"
            ? "GetCashMethodByDate"
            : "GetAccuralMethodByDate"
        }`;

  const response = await fetch(endpoint, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      dateFrom,
      dateTo,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Не удалось загрузить данные ОПиУ (${response.status}). ${errorText}`.trim(),
    );
  }

  const payload = await response.json();
  if (isOzon) {
    return normalizeOzonProfitAndLossPayload(payload);
  }

  return isWildberries
    ? normalizeWildberriesProfitAndLossPayload(payload)
    : normalizeJournalProfitAndLossPayload(payload);
}

export async function buildProfitAndLossContext({
  token,
  context,
}: {
  token: string;
  context: ProfitAndLossChatContextRequest;
}): Promise<PreparedAiContext> {
  const normalized = await fetchProfitAndLossData({
    token,
    dateFrom: context.dateFrom,
    dateTo: context.dateTo,
    reportMethod: context.reportMethod,
  });

  const monthlyReports = [...normalized.MonthlyReports].sort((left, right) =>
    left.JournalPnLDate.localeCompare(right.JournalPnLDate),
  );
  const total = normalized.PnLReportTotal;
  const methodLabel = getProfitAndLossMethodLabel(context.reportMethod);
  const periodLabel = formatPeriodLabel(context.dateFrom, context.dateTo);

  return {
    type: "profit-and-loss",
    title: "ОПиУ",
    periodLabel: `${methodLabel}, ${periodLabel}`,
    data: {
      report: "Отчет о прибылях и убытках",
      method: methodLabel,
      period: {
        dateFrom: context.dateFrom,
        dateTo: context.dateTo,
        label: periodLabel,
      },
      summary: {
        income: total.IncomeSum,
        directExpenses: total.DirectExpensesSum,
        grossProfit: total.GrossProfitSum,
        grossProfitMargin: roundMetric(total.GrossProfitMargin),
        indirectExpenses: total.IndirectExpenseSum,
        operatingProfit: total.OperatingProfitSum,
        operatingProfitMargin: roundMetric(total.OperatingProfitMargin),
        otherIncome: total.OtherIncomeSum,
        otherExpense: total.OtherExpenseSum,
        netProfit: total.NetProfitSum,
        netProfitMargin: roundMetric(total.NetProfitMargin),
        profitWithdrawal: total.ProfitWithdrawalSum,
        retainedEarnings: total.RetainedEarnings,
      },
      monthlyDynamics: monthlyReports.map((report) => ({
        period: formatMonthLabel(report.JournalPnLDate),
        income: report.JournalPnLReport.IncomeSum,
        directExpenses: report.JournalPnLReport.DirectExpensesSum,
        grossProfit: report.JournalPnLReport.GrossProfitSum,
        operatingProfit: report.JournalPnLReport.OperatingProfitSum,
        netProfit: report.JournalPnLReport.NetProfitSum,
        netProfitMargin: roundMetric(report.JournalPnLReport.NetProfitMargin),
      })),
      topIncomeCategories: getTopCategories(total.Income),
      topDirectExpenseCategories: getTopCategories(total.DirectExpenses),
      topIndirectExpenseCategories: getTopCategories(total.IndirectExpense),
      notableSignals: buildNotableSignals(
        monthlyReports,
        total,
        context.reportMethod,
      ),
    },
  };
}
