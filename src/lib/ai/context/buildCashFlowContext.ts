import type {
  CashFlowChatContextRequest,
  CashFlowViewMode,
  PreparedAiContext,
} from "@/lib/ai/types";

type PaymentResult = {
  paymentDate?: string;
  PaymentDate?: string;
  paymentAmount?: unknown;
  PaymentAmount?: unknown;
};

type PaymentArticle = {
  id?: string;
  Id?: string;
  name?: string;
  Name?: string;
  result?: PaymentResult[];
  Result?: PaymentResult[];
};

type PaymentCategory = {
  categoryName?: string;
  CategoryName?: string;
  articles?: PaymentArticle[];
  Articles?: PaymentArticle[];
};

type CashFlowActivity = {
  income?: Record<string, unknown>;
  Income?: Record<string, unknown>;
  consumption?: Record<string, unknown>;
  Consumption?: Record<string, unknown>;
  typeOfPayment_1?: PaymentCategory[];
  TypeOfPayment_1?: PaymentCategory[];
  typeOfPayment_2?: PaymentCategory[];
  TypeOfPayment_2?: PaymentCategory[];
};

type CashFlowPayload = Record<string, unknown> & {
  operating?: CashFlowActivity;
  investment?: CashFlowActivity;
  financial?: CashFlowActivity;
  technicalOperations?: CashFlowActivity;
  personalIncomeExpenses?: CashFlowActivity;
};

type ActivityKey =
  | "operating"
  | "investment"
  | "financial"
  | "technicalOperations"
  | "personalIncomeExpenses";

type CategoryTotal = {
  activity: string;
  category: string;
  amount: number;
};

const ACTIVITY_LABELS: Record<ActivityKey, string> = {
  operating: "Операционная деятельность",
  investment: "Инвестиционная деятельность",
  financial: "Финансовая деятельность",
  technicalOperations: "Техническая деятельность",
  personalIncomeExpenses: "Личные доходы/расходы",
};

const PERIOD_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const MONTH_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  month: "short",
  year: "numeric",
});

const toNumber = (value: unknown) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const pickText = (...values: Array<string | undefined>) => {
  const firstFilled = values.find(
    (value): value is string => typeof value === "string" && value.trim().length > 0,
  );

  return firstFilled ?? "";
};

const pickArray = <T>(...values: Array<T[] | undefined>) => {
  const firstNonEmpty = values.find(
    (value): value is T[] => Array.isArray(value) && value.length > 0,
  );

  if (firstNonEmpty) {
    return firstNonEmpty;
  }

  const firstDefined = values.find((value): value is T[] => Array.isArray(value));
  return firstDefined ?? [];
};

function formatPeriodLabel(dateFrom: string, dateTo: string) {
  const start = new Date(`${dateFrom}T00:00:00`);
  const end = new Date(`${dateTo}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${dateFrom} - ${dateTo}`;
  }

  return PERIOD_FORMATTER.formatRange(start, end);
}

function getViewModeLabel(viewMode: CashFlowViewMode) {
  return viewMode === "monthly" ? "Месячный режим" : "Квартальный режим";
}

function normalizeMonthKey(value: string) {
  if (/^\d{4}-\d{2}$/.test(value)) {
    return value;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}`;
}

function extractMonthEntries(activity: CashFlowActivity | undefined) {
  const incomeEntries = Object.entries(activity?.income ?? activity?.Income ?? {});
  const consumptionEntries = Object.entries(
    activity?.consumption ?? activity?.Consumption ?? {},
  );

  return {
    incomeEntries,
    consumptionEntries,
  };
}

function getSortedMonths(payload: CashFlowPayload) {
  const months = new Set<string>();

  (Object.keys(ACTIVITY_LABELS) as ActivityKey[]).forEach((key) => {
    const activity = payload[key];
    const { incomeEntries, consumptionEntries } = extractMonthEntries(activity);

    incomeEntries.forEach(([month]) => months.add(normalizeMonthKey(month)));
    consumptionEntries.forEach(([month]) => months.add(normalizeMonthKey(month)));
  });

  return [...months].sort((left, right) => left.localeCompare(right));
}

function formatMonthLabel(month: string) {
  const parsed = new Date(`${month}-01T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return month;
  }

  return MONTH_FORMATTER.format(parsed);
}

function quarterKeyFromMonth(month: string) {
  const [year, monthNumber] = month.split("-");
  const quarter = Math.floor((Number(monthNumber) - 1) / 3) + 1;
  return `${year}-Q${quarter}`;
}

function quarterLabelFromKey(value: string) {
  const [year, quarter] = value.split("-");
  return `${quarter} ${year}`;
}

function aggregatePeriods(
  months: string[],
  byMonth: Record<string, { inflow: number; outflow: number; net: number }>,
  viewMode: CashFlowViewMode,
) {
  if (viewMode === "monthly") {
    return months.map((month) => ({
      periodKey: month,
      periodLabel: formatMonthLabel(month),
      inflow: byMonth[month]?.inflow ?? 0,
      outflow: byMonth[month]?.outflow ?? 0,
      net: byMonth[month]?.net ?? 0,
    }));
  }

  const quarterMap = new Map<
    string,
    { inflow: number; outflow: number; net: number }
  >();

  for (const month of months) {
    const quarterKey = quarterKeyFromMonth(month);
    const current = quarterMap.get(quarterKey) ?? {
      inflow: 0,
      outflow: 0,
      net: 0,
    };

    current.inflow += byMonth[month]?.inflow ?? 0;
    current.outflow += byMonth[month]?.outflow ?? 0;
    current.net += byMonth[month]?.net ?? 0;

    quarterMap.set(quarterKey, current);
  }

  return [...quarterMap.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([periodKey, values]) => ({
      periodKey,
      periodLabel: quarterLabelFromKey(periodKey),
      inflow: values.inflow,
      outflow: values.outflow,
      net: values.net,
    }));
}

function getActivityBreakdown(payload: CashFlowPayload) {
  return (Object.keys(ACTIVITY_LABELS) as ActivityKey[]).map((key) => {
    const activity = payload[key] as CashFlowActivity | undefined;
    const inflow = Object.values(
      (activity?.income ?? activity?.Income ?? {}) as Record<string, unknown>,
    ).reduce<number>((sum, value) => sum + toNumber(value), 0);
    const outflow = Object.values(
      (activity?.consumption ?? activity?.Consumption ?? {}) as Record<
        string,
        unknown
      >,
    ).reduce<number>((sum, value) => sum + toNumber(value), 0);

    return {
      activityKey: key,
      activityLabel: ACTIVITY_LABELS[key],
      inflow,
      outflow,
      net: inflow - outflow,
    };
  });
}

function getCategoryTotals(
  payload: CashFlowPayload,
  kind: "inflow" | "outflow",
): CategoryTotal[] {
  const totals = new Map<string, CategoryTotal>();

  (Object.keys(ACTIVITY_LABELS) as ActivityKey[]).forEach((activityKey) => {
    const activity = payload[activityKey];
    const categories =
      kind === "inflow"
        ? pickArray(activity?.typeOfPayment_1, activity?.TypeOfPayment_1)
        : pickArray(activity?.typeOfPayment_2, activity?.TypeOfPayment_2);

    categories.forEach((category) => {
      const articles = pickArray(category.articles, category.Articles);
      const amount = articles.reduce((sum, article) => {
        const results = pickArray(article.result, article.Result);
        return (
          sum +
          results.reduce(
            (resultsSum, result) =>
              resultsSum + toNumber(result.paymentAmount ?? result.PaymentAmount),
            0,
          )
        );
      }, 0);

      if (!amount) {
        return;
      }

      const categoryName = pickText(category.categoryName, category.CategoryName);
      const mapKey = `${activityKey}:${categoryName}`;
      const existing = totals.get(mapKey);

      if (existing) {
        existing.amount += amount;
        return;
      }

      totals.set(mapKey, {
        activity: ACTIVITY_LABELS[activityKey],
        category: categoryName,
        amount,
      });
    });
  });

  return [...totals.values()]
    .sort((left, right) => right.amount - left.amount)
    .slice(0, 8);
}

function buildSignals({
  periods,
  totalInflow,
  totalOutflow,
  totalNet,
  topOutflowCategories,
}: {
  periods: Array<{ periodLabel: string; inflow: number; outflow: number; net: number }>;
  totalInflow: number;
  totalOutflow: number;
  totalNet: number;
  topOutflowCategories: CategoryTotal[];
}) {
  const signals: string[] = [];
  const negativePeriods = periods.filter((period) => period.net < 0);

  if (negativePeriods.length) {
    signals.push(
      `Отрицательный чистый денежный поток есть в ${negativePeriods.length} период(ах): ${negativePeriods
        .slice(0, 3)
        .map((period) => period.periodLabel)
        .join(", ")}.`,
    );
  }

  if (totalOutflow > totalInflow && totalInflow > 0) {
    signals.push(
      "Совокупные выбытия превышают поступления за выбранный период, это создает давление на ликвидность.",
    );
  }

  const largestOutflowCategory = topOutflowCategories[0];

  if (largestOutflowCategory) {
    signals.push(
      `Крупнейшая статья выбытия: ${largestOutflowCategory.category} (${largestOutflowCategory.activity}).`,
    );
  }

  signals.push(
    totalNet >= 0
      ? "По выбранному периоду чистый денежный поток положительный."
      : "По выбранному периоду чистый денежный поток отрицательный.",
  );

  return signals.slice(0, 5);
}

async function fetchCashFlowData({
  token,
  dateFrom,
  dateTo,
}: {
  token: string;
  dateFrom: string;
  dateTo: string;
}) {
  const response = await fetch(
    `${process.env.URL_BACK}/finapi/DDS/GetDate?dateTo=${dateFrom}&dateEnd=${dateTo}`,
    {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
        dateTo: dateFrom,
        dateEnd: dateTo,
        "Content-Type": "application/json",
      },
    },
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Не удалось загрузить данные ДДС (${response.status}). ${errorText}`.trim(),
    );
  }

  return (await response.json()) as CashFlowPayload;
}

export async function buildCashFlowContext({
  token,
  context,
}: {
  token: string;
  context: CashFlowChatContextRequest;
}): Promise<PreparedAiContext> {
  const payload = await fetchCashFlowData({
    token,
    dateFrom: context.dateFrom,
    dateTo: context.dateTo,
  });

  const months = getSortedMonths(payload);
  const byMonth = Object.fromEntries(
    months.map((month) => {
      const inflow = (Object.keys(ACTIVITY_LABELS) as ActivityKey[]).reduce(
        (sum, key) =>
          sum + toNumber(payload[key]?.income?.[month] ?? payload[key]?.Income?.[month]),
        0,
      );
      const outflow = (Object.keys(ACTIVITY_LABELS) as ActivityKey[]).reduce(
        (sum, key) =>
          sum +
          toNumber(
            payload[key]?.consumption?.[month] ?? payload[key]?.Consumption?.[month],
          ),
        0,
      );

      return [
        month,
        {
          inflow,
          outflow,
          net: inflow - outflow,
        },
      ];
    }),
  ) as Record<string, { inflow: number; outflow: number; net: number }>;

  const periods = aggregatePeriods(months, byMonth, context.viewMode);
  const activityBreakdown = getActivityBreakdown(payload);
  const topInflowCategories = getCategoryTotals(payload, "inflow");
  const topOutflowCategories = getCategoryTotals(payload, "outflow");
  const totalInflow = periods.reduce((sum, period) => sum + period.inflow, 0);
  const totalOutflow = periods.reduce((sum, period) => sum + period.outflow, 0);
  const totalNet = periods.reduce((sum, period) => sum + period.net, 0);
  const periodLabel = formatPeriodLabel(context.dateFrom, context.dateTo);

  return {
    type: "cash-flow",
    title: "ДДС",
    periodLabel: `${getViewModeLabel(context.viewMode)}, ${periodLabel}`,
    data: {
      report: "Движение денежных средств",
      viewMode: getViewModeLabel(context.viewMode),
      period: {
        dateFrom: context.dateFrom,
        dateTo: context.dateTo,
        label: periodLabel,
      },
      summary: {
        totalInflow,
        totalOutflow,
        totalNet,
        positivePeriodsCount: periods.filter((period) => period.net > 0).length,
        negativePeriodsCount: periods.filter((period) => period.net < 0).length,
      },
      periodDynamics: periods,
      activityBreakdown,
      topInflowCategories,
      topOutflowCategories,
      notableSignals: buildSignals({
        periods,
        totalInflow,
        totalOutflow,
        totalNet,
        topOutflowCategories,
      }),
    },
  };
}
