import type {
  OzonIncomeStatement,
  OzonIncomeStatementGroup,
  OzonIncomeStatementReportRow,
  OzonIncomeStatementServiceGroup,
  SalesAnalyticsResponse,
} from "@/types/types";

export type ProfitAndLossReportMethod =
  | "cash"
  | "accrual"
  | "wildberries"
  | "ozon";

export interface CategoryData {
  CategoryName: string;
  PaymentSum: number;
  SubCategories: CategoryData[];
}

export interface PnLReportData {
  Income?: CategoryData[];
  IncomeSum: number;
  DirectExpenses?: CategoryData[];
  DirectExpensesSum: number;
  GrossProfitSum: number;
  GrossProfitMargin: number;
  IndirectExpense?: CategoryData[];
  IndirectExpenseSum: number;
  OperatingProfitSum: number;
  OperatingProfitMargin: number;
  OtherIncome?: CategoryData[];
  OtherIncomeSum: number;
  OtherExpense?: CategoryData[];
  OtherExpenseSum: number;
  NetProfitSum: number;
  NetProfitMargin: number;
  ProfitWithdrawal?: CategoryData[];
  ProfitWithdrawalSum: number;
  RetainedEarnings: number;
}

export interface ProfitAndLossRow {
  JournalPnLDate: string;
  JournalPnLReport: PnLReportData;
}

export interface NormalizedProfitAndLossPayload {
  PnLReportTotal: PnLReportData;
  MonthlyReports: ProfitAndLossRow[];
}

type JournalApiCategory = {
  categoryName?: string;
  CategoryName?: string;
  paymentSum?: unknown;
  PaymentSum?: unknown;
  subCategories?: JournalApiCategory[];
  SubCategories?: JournalApiCategory[];
};

type JournalApiReport = {
  income?: JournalApiCategory[];
  Income?: JournalApiCategory[];
  incomeSum?: unknown;
  IncomeSum?: unknown;
  directExpenses?: JournalApiCategory[];
  DirectExpenses?: JournalApiCategory[];
  directExpensesSum?: unknown;
  DirectExpensesSum?: unknown;
  grossProfitSum?: unknown;
  GrossProfitSum?: unknown;
  grossProfitMargin?: unknown;
  GrossProfitMargin?: unknown;
  indirectExpense?: JournalApiCategory[];
  IndirectExpense?: JournalApiCategory[];
  indirectExpenseSum?: unknown;
  IndirectExpenseSum?: unknown;
  operatingProfitSum?: unknown;
  OperatingProfitSum?: unknown;
  operatingProfitMargin?: unknown;
  OperatingProfitMargin?: unknown;
  otherIncome?: JournalApiCategory[];
  OtherIncome?: JournalApiCategory[];
  otherIncomeSum?: unknown;
  OtherIncomeSum?: unknown;
  otherExpense?: JournalApiCategory[];
  OtherExpense?: JournalApiCategory[];
  otherExpenseSum?: unknown;
  OtherExpenseSum?: unknown;
  netProfitSum?: unknown;
  NetProfitSum?: unknown;
  netProfitMargin?: unknown;
  NetProfitMargin?: unknown;
  profitWithdrawal?: JournalApiCategory[];
  ProfitWithdrawal?: JournalApiCategory[];
  profitWithdrawalSum?: unknown;
  ProfitWithdrawalSum?: unknown;
  retainedEarnings?: unknown;
  RetainedEarnings?: unknown;
};

type JournalApiMonthly = {
  journalPnLDate?: string;
  JournalPnLDate?: string;
  journalPnLReport?: JournalApiReport;
  JournalPnLReport?: JournalApiReport;
};

type JournalApiPayload = {
  pnLReportTotal?: JournalApiReport;
  PnLReportTotal?: JournalApiReport;
  monthlyReports?: JournalApiMonthly[];
  MonthlyReports?: JournalApiMonthly[];
};

type OperationResultInput = {
  paymentAmount?: unknown;
  PaymentAmount?: unknown;
};

type OperationArticleInput = {
  name?: string;
  Name?: string;
  result?: OperationResultInput[];
  Result?: OperationResultInput[];
};

type OperationCategoryInput = {
  categoryName?: string;
  CategoryName?: string;
  articles?: OperationArticleInput[];
  Articles?: OperationArticleInput[];
};

const EPSILON = 0.000001;

export const emptyProfitAndLossSummary: PnLReportData = {
  IncomeSum: 0,
  DirectExpensesSum: 0,
  GrossProfitSum: 0,
  GrossProfitMargin: 0,
  IndirectExpenseSum: 0,
  OperatingProfitSum: 0,
  OperatingProfitMargin: 0,
  OtherIncomeSum: 0,
  OtherExpenseSum: 0,
  NetProfitSum: 0,
  NetProfitMargin: 0,
  ProfitWithdrawalSum: 0,
  RetainedEarnings: 0,
};

const toNumber = (value: unknown): number => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const normalizedValue = value.replace(/\s/g, "").replace(",", ".").trim();

    if (!normalizedValue) {
      return 0;
    }

    const parsedValue = Number(normalizedValue);
    return Number.isFinite(parsedValue) ? parsedValue : 0;
  }

  return 0;
};

const pickArray = <T>(...values: Array<T[] | undefined>): T[] => {
  const firstNonEmpty = values.find(
    (value): value is T[] => Array.isArray(value) && value.length > 0,
  );

  if (firstNonEmpty) {
    return firstNonEmpty;
  }

  const firstDefined = values.find((value): value is T[] =>
    Array.isArray(value),
  );
  return firstDefined ?? [];
};

const pickText = (...values: Array<string | undefined>) => {
  const firstFilled = values.find(
    (value): value is string =>
      typeof value === "string" && value.trim().length > 0,
  );

  return firstFilled?.trim() ?? "";
};

const pickMaybeText = (...values: Array<string | null | undefined>) =>
  pickText(...values.map((value) => value ?? undefined));

const pickNumber = (...values: unknown[]) => {
  const firstDefined = values.find(
    (value) => value !== undefined && value !== null,
  );

  return toNumber(firstDefined);
};

const hasMeaningfulValue = (value: number) => Math.abs(value) > EPSILON;

const calculateMargin = (value: number, base: number) =>
  hasMeaningfulValue(base) ? (value / base) * 100 : 0;

const cloneCategory = (category: CategoryData): CategoryData => ({
  CategoryName: category.CategoryName,
  PaymentSum: category.PaymentSum,
  SubCategories: category.SubCategories.map(cloneCategory),
});

const createCategory = (
  name: string,
  amount: number,
  subCategories: CategoryData[] = [],
): CategoryData | null => {
  const normalizedName = name.trim();
  const normalizedChildren = subCategories.filter(
    (item) =>
      item.CategoryName.trim().length > 0 &&
      (hasMeaningfulValue(item.PaymentSum) || item.SubCategories.length > 0),
  );

  if (
    !normalizedName ||
    (!hasMeaningfulValue(amount) && normalizedChildren.length === 0)
  ) {
    return null;
  }

  return {
    CategoryName: normalizedName,
    PaymentSum: amount,
    SubCategories: normalizedChildren,
  };
};

const mergeSingleCategory = (
  target: CategoryData[],
  category: CategoryData,
): void => {
  const existing = target.find(
    (item) => item.CategoryName === category.CategoryName,
  );

  if (!existing) {
    target.push(cloneCategory(category));
    return;
  }

  existing.PaymentSum += category.PaymentSum;
  category.SubCategories.forEach((child) =>
    mergeSingleCategory(existing.SubCategories, child),
  );
};

const appendCategory = (
  target: CategoryData[],
  category: CategoryData | null,
): void => {
  if (!category) {
    return;
  }

  mergeSingleCategory(target, category);
};

const mergeCategoryLists = (
  base: CategoryData[] | undefined,
  incoming: CategoryData[] | undefined,
) => {
  const result = (base ?? []).map(cloneCategory);

  (incoming ?? []).forEach((category) => {
    mergeSingleCategory(result, category);
  });

  return result;
};

const sumCategoryAmounts = (categories: CategoryData[] | undefined) =>
  (categories ?? []).reduce((sum, category) => sum + category.PaymentSum, 0);

const reconcileCategoryList = (
  categories: CategoryData[],
  expectedSum: number,
  label: string,
) => {
  const delta = expectedSum - sumCategoryAmounts(categories);

  if (hasMeaningfulValue(delta)) {
    appendCategory(categories, createCategory(label, delta));
  }

  return categories;
};

const chooseResolvedAmount = (primary: number, fallback: number) =>
  hasMeaningfulValue(primary) || !hasMeaningfulValue(fallback)
    ? primary
    : fallback;

const mapJournalCategories = (
  categories: JournalApiCategory[] = [],
): CategoryData[] =>
  categories.map((category) => ({
    CategoryName: pickText(category.categoryName, category.CategoryName),
    PaymentSum: toNumber(category.paymentSum ?? category.PaymentSum),
    SubCategories: mapJournalCategories(
      pickArray(category.subCategories, category.SubCategories),
    ),
  }));

const mapJournalReport = (report: JournalApiReport = {}): PnLReportData => ({
  Income: mapJournalCategories(pickArray(report.income, report.Income)),
  IncomeSum: toNumber(report.incomeSum ?? report.IncomeSum),
  DirectExpenses: mapJournalCategories(
    pickArray(report.directExpenses, report.DirectExpenses),
  ),
  DirectExpensesSum: toNumber(
    report.directExpensesSum ?? report.DirectExpensesSum,
  ),
  GrossProfitSum: toNumber(report.grossProfitSum ?? report.GrossProfitSum),
  GrossProfitMargin: toNumber(
    report.grossProfitMargin ?? report.GrossProfitMargin,
  ),
  IndirectExpense: mapJournalCategories(
    pickArray(report.indirectExpense, report.IndirectExpense),
  ),
  IndirectExpenseSum: toNumber(
    report.indirectExpenseSum ?? report.IndirectExpenseSum,
  ),
  OperatingProfitSum: toNumber(
    report.operatingProfitSum ?? report.OperatingProfitSum,
  ),
  OperatingProfitMargin: toNumber(
    report.operatingProfitMargin ?? report.OperatingProfitMargin,
  ),
  OtherIncome: mapJournalCategories(
    pickArray(report.otherIncome, report.OtherIncome),
  ),
  OtherIncomeSum: toNumber(report.otherIncomeSum ?? report.OtherIncomeSum),
  OtherExpense: mapJournalCategories(
    pickArray(report.otherExpense, report.OtherExpense),
  ),
  OtherExpenseSum: toNumber(report.otherExpenseSum ?? report.OtherExpenseSum),
  NetProfitSum: toNumber(report.netProfitSum ?? report.NetProfitSum),
  NetProfitMargin: toNumber(report.netProfitMargin ?? report.NetProfitMargin),
  ProfitWithdrawal: mapJournalCategories(
    pickArray(report.profitWithdrawal, report.ProfitWithdrawal),
  ),
  ProfitWithdrawalSum: toNumber(
    report.profitWithdrawalSum ?? report.ProfitWithdrawalSum,
  ),
  RetainedEarnings: toNumber(
    report.retainedEarnings ?? report.RetainedEarnings,
  ),
});

const mapOperationCategories = (
  categories: OperationCategoryInput[] | undefined,
  sign: number,
) => {
  const result: CategoryData[] = [];

  (categories ?? []).forEach((category) => {
    const children: CategoryData[] = [];

    pickArray(category.articles, category.Articles).forEach((article) => {
      const amount =
        sign *
        pickArray(article.result, article.Result).reduce(
          (sum, item) =>
            sum + toNumber(item.paymentAmount ?? item.PaymentAmount),
          0,
        );

      appendCategory(
        children,
        createCategory(pickText(article.name, article.Name), amount),
      );
    });

    appendCategory(
      result,
      createCategory(
        pickText(category.categoryName, category.CategoryName),
        sumCategoryAmounts(children),
        children,
      ),
    );
  });

  return result;
};

const mapWildberriesIncomeCategories = (
  entry: SalesAnalyticsResponse,
  expectedSum: number,
) => {
  const categories: CategoryData[] = [];

  (entry.income ?? []).forEach((incomeBlock) => {
    const details = incomeBlock.incomeDetailing ?? [];

    if (!details.length) {
      appendCategory(
        categories,
        createCategory("Продажи", toNumber(incomeBlock.income)),
      );
      return;
    }

    details.forEach((detail) => {
      appendCategory(
        categories,
        createCategory("Продажи", toNumber(detail.sales)),
      );
      appendCategory(
        categories,
        createCategory("Самовыкупы", toNumber(detail.selfPurchasesIncome)),
      );
    });
  });

  return reconcileCategoryList(categories, expectedSum, "Прочая выручка");
};

const mapWildberriesDirectExpenseCategories = (
  entry: SalesAnalyticsResponse,
  expectedSum: number,
) => {
  const categories: CategoryData[] = [];

  (entry.directExpenses ?? []).forEach((expenseBlock) => {
    (expenseBlock.directExpensesDetail ?? []).forEach((detail) => {
      const saleDetail = detail.directExpenseSaleDetail;

      appendCategory(
        categories,
        createCategory(
          "Комиссия Wildberries",
          toNumber(saleDetail?.commissionPercent),
        ),
      );
      appendCategory(
        categories,
        createCategory("Эквайринг", toNumber(saleDetail?.acquiringFee)),
      );

      const logisticsChildren: CategoryData[] = [];
      (saleDetail?.logisticReport ?? []).forEach((item) => {
        appendCategory(
          logisticsChildren,
          createCategory(
            pickText(item.bonusTypeName),
            toNumber(item.deliveryRub),
          ),
        );
      });
      appendCategory(
        categories,
        createCategory(
          "Логистика",
          toNumber(saleDetail?.logisticsTotal),
          logisticsChildren,
        ),
      );

      appendCategory(
        categories,
        createCategory("Платное хранение", toNumber(saleDetail?.paidStorage)),
      );
      appendCategory(
        categories,
        createCategory(
          "Платная приемка",
          toNumber(saleDetail?.paidAcceptances),
        ),
      );
      appendCategory(
        categories,
        createCategory("Удержания", toNumber(saleDetail?.retention)),
      );
      appendCategory(
        categories,
        createCategory("Подписка Jam", toNumber(saleDetail?.subscriptionJam)),
      );
      appendCategory(
        categories,
        createCategory(
          "Продвижение Wildberries",
          toNumber(saleDetail?.promotionWb),
        ),
      );
      appendCategory(
        categories,
        createCategory("WB Media", toNumber(saleDetail?.wbMedia)),
      );
      appendCategory(
        categories,
        createCategory("Штрафы", toNumber(saleDetail?.detentionFines)),
      );
      appendCategory(
        categories,
        createCategory(
          "Списание баллов лояльности",
          toNumber(saleDetail?.loyaltyPointsDeduction),
        ),
      );

      const selfPurchaseChildren: CategoryData[] = [];
      appendCategory(
        selfPurchaseChildren,
        createCategory(
          "Себестоимость самовыкупов",
          toNumber(detail.selfPurchases?.selfPurchasesDetail?.costPriceSP),
        ),
      );
      appendCategory(
        selfPurchaseChildren,
        createCategory(
          "Логистика самовыкупов",
          toNumber(detail.selfPurchases?.selfPurchasesDetail?.logisticsSP),
        ),
      );
      appendCategory(
        selfPurchaseChildren,
        createCategory(
          "Эквайринг самовыкупов",
          toNumber(detail.selfPurchases?.selfPurchasesDetail?.acquiringSP),
        ),
      );
      appendCategory(
        selfPurchaseChildren,
        createCategory(
          "Комиссия самовыкупов",
          toNumber(detail.selfPurchases?.selfPurchasesDetail?.commissionSP),
        ),
      );
      appendCategory(
        categories,
        createCategory(
          "Самовыкупы",
          toNumber(detail.selfPurchases?.selfPurchasesCost),
          selfPurchaseChildren,
        ),
      );

      const costPriceChildren: CategoryData[] = [];
      appendCategory(
        costPriceChildren,
        createCategory(
          "Себестоимость продаж",
          toNumber(detail.costPrice?.costPriceSales),
        ),
      );
      appendCategory(
        costPriceChildren,
        createCategory(
          "Компенсации себестоимости",
          toNumber(detail.costPrice?.costPriceCompensationSum),
          [
            createCategory(
              "Брак",
              toNumber(
                detail.costPrice?.costPriceCompensation
                  ?.compensationForDefectCostPrice,
              ),
            ),
            createCategory(
              "Потерянные товары",
              toNumber(
                detail.costPrice?.costPriceCompensation
                  ?.compensationForLostGoodsCostPrice,
              ),
            ),
            createCategory(
              "Подмена товаров",
              toNumber(
                detail.costPrice?.costPriceCompensation
                  ?.compensationForReplacedGoodsCostPrice,
              ),
            ),
            createCategory(
              "Повреждение товаров",
              toNumber(
                detail.costPrice?.costPriceCompensation
                  ?.compensationForDamageCostPrice,
              ),
            ),
            createCategory(
              "Добровольный возврат",
              toNumber(
                detail.costPrice?.costPriceCompensation
                  ?.voluntaryReturnCompensationCostPrice,
              ),
            ),
            createCategory(
              "Самовыкуп",
              toNumber(
                detail.costPrice?.costPriceCompensation?.selfBuyoutCostPrice,
              ),
            ),
          ].filter((item): item is CategoryData => item !== null),
        ),
      );
      appendCategory(
        categories,
        createCategory(
          "Себестоимость",
          toNumber(
            (
              detail as typeof detail & {
                totalCostPrice?: unknown;
              }
            ).totalCostPrice ?? detail.costPriceSum,
          ),
          costPriceChildren,
        ),
      );
    });
  });

  return reconcileCategoryList(
    categories,
    expectedSum,
    "Прочие прямые расходы",
  );
};

const mapWildberriesOtherCategories = (
  entry: SalesAnalyticsResponse,
  operatingProfit: number,
  netProfit: number,
) => {
  const incomeCategories: CategoryData[] = [];
  const expenseCategories: CategoryData[] = [];

  (entry.directExpenses ?? []).forEach((expenseBlock) => {
    (expenseBlock.directExpensesDetail ?? []).forEach((detail) => {
      const saleDetail = detail.directExpenseSaleDetail;
      appendCategory(
        incomeCategories,
        createCategory(
          "Компенсации от Wildberries",
          toNumber(saleDetail?.otherCompensationFromWb),
        ),
      );

      const rewardAdjustment = toNumber(saleDetail?.wbRewardAdjustment);
      if (rewardAdjustment > 0) {
        appendCategory(
          incomeCategories,
          createCategory("Корректировка вознаграждения WB", rewardAdjustment),
        );
      } else if (rewardAdjustment < 0) {
        appendCategory(
          expenseCategories,
          createCategory(
            "Корректировка вознаграждения WB",
            Math.abs(rewardAdjustment),
          ),
        );
      }
    });
  });

  appendCategory(
    expenseCategories,
    createCategory("Обслуживание долга", toNumber(entry.debtServiceExpenses)),
  );
  appendCategory(
    expenseCategories,
    createCategory(
      "Амортизация и лизинг",
      toNumber(entry.depreciationAndLeasing),
    ),
  );
  appendCategory(expenseCategories, createCategory("НДС", toNumber(entry.nds)));
  appendCategory(
    expenseCategories,
    createCategory(
      "Налоги, кроме зарплатных",
      toNumber(entry.taxesExceptSalary),
    ),
  );

  const expectedNetImpact = netProfit - operatingProfit;
  const currentNetImpact =
    sumCategoryAmounts(incomeCategories) -
    sumCategoryAmounts(expenseCategories);
  const deltaImpact = expectedNetImpact - currentNetImpact;

  if (deltaImpact > EPSILON) {
    appendCategory(
      incomeCategories,
      createCategory("Прочие доходы и корректировки", deltaImpact),
    );
  } else if (deltaImpact < -EPSILON) {
    appendCategory(
      expenseCategories,
      createCategory("Прочие расходы и корректировки", Math.abs(deltaImpact)),
    );
  }

  return {
    incomeCategories,
    expenseCategories,
  };
};

const mapWildberriesReport = (entry: SalesAnalyticsResponse): PnLReportData => {
  const providedIncomeSum = (entry.income ?? []).reduce(
    (sum, incomeBlock) => sum + toNumber(incomeBlock.income),
    0,
  );
  const providedDirectExpensesSum = (entry.directExpenses ?? []).reduce(
    (sum, expenseBlock) => sum + toNumber(expenseBlock.directExpensesSum),
    0,
  );
  const providedGrossProfit = toNumber(entry.grossMargin);
  const fallbackGrossProfit = providedIncomeSum - providedDirectExpensesSum;
  const grossProfit = chooseResolvedAmount(
    providedGrossProfit,
    fallbackGrossProfit,
  );

  const incomeSum = chooseResolvedAmount(
    providedIncomeSum,
    providedDirectExpensesSum + grossProfit,
  );
  const directExpensesSum = chooseResolvedAmount(
    providedDirectExpensesSum,
    incomeSum - grossProfit,
  );

  const incomeCategories = mapWildberriesIncomeCategories(entry, incomeSum);
  const directExpenseCategories = mapWildberriesDirectExpenseCategories(
    entry,
    directExpensesSum,
  );

  const operationalIncomeTotal = toNumber(entry.operationalIncome?.totalIncome);
  const operationalExpenseTotal = toNumber(
    entry.operationalExpenses?.totalExpenses,
  );
  const knownIndirectSum = operationalExpenseTotal - operationalIncomeTotal;

  const providedOperatingProfit = toNumber(entry.operationalProfit);
  const operatingProfit = chooseResolvedAmount(
    providedOperatingProfit,
    grossProfit - knownIndirectSum,
  );
  const indirectExpenseSum = grossProfit - operatingProfit;

  const indirectExpenseCategories = mergeCategoryLists(
    mapOperationCategories(
      entry.operationalExpenses?.expensesDetail as
        | OperationCategoryInput[]
        | undefined,
      1,
    ),
    mapOperationCategories(
      entry.operationalIncome?.incomeDetail as
        | OperationCategoryInput[]
        | undefined,
      -1,
    ),
  );
  reconcileCategoryList(
    indirectExpenseCategories,
    indirectExpenseSum,
    "Прочие операционные корректировки",
  );

  const providedProfitBeforeTax = toNumber(entry.profitBeforeTax);
  const calculatedProfitBeforeTax =
    operatingProfit -
    toNumber(entry.debtServiceExpenses) -
    toNumber(entry.depreciationAndLeasing);
  const resolvedProfitBeforeTax = chooseResolvedAmount(
    providedProfitBeforeTax,
    calculatedProfitBeforeTax,
  );

  const providedNetProfit = toNumber(entry.netProfit);
  const calculatedNetProfit =
    resolvedProfitBeforeTax -
    toNumber(entry.nds) -
    toNumber(entry.taxesExceptSalary);
  const netProfit = chooseResolvedAmount(
    providedNetProfit,
    calculatedNetProfit,
  );

  const { incomeCategories: otherIncomeCategories, expenseCategories } =
    mapWildberriesOtherCategories(entry, operatingProfit, netProfit);

  const profitWithdrawalCategories: CategoryData[] = [];
  appendCategory(
    profitWithdrawalCategories,
    createCategory("Дивиденды", toNumber(entry.dividendsPaid)),
  );

  const retainedEarnings = chooseResolvedAmount(
    toNumber(entry.retainedEarnings),
    toNumber(entry.accumulatedProfit),
  );

  return {
    Income: incomeCategories,
    IncomeSum: incomeSum,
    DirectExpenses: directExpenseCategories,
    DirectExpensesSum: directExpensesSum,
    GrossProfitSum: grossProfit,
    GrossProfitMargin: calculateMargin(grossProfit, incomeSum),
    IndirectExpense: indirectExpenseCategories,
    IndirectExpenseSum: indirectExpenseSum,
    OperatingProfitSum: operatingProfit,
    OperatingProfitMargin: calculateMargin(operatingProfit, incomeSum),
    OtherIncome: otherIncomeCategories,
    OtherIncomeSum: sumCategoryAmounts(otherIncomeCategories),
    OtherExpense: expenseCategories,
    OtherExpenseSum: sumCategoryAmounts(expenseCategories),
    NetProfitSum: netProfit,
    NetProfitMargin: calculateMargin(netProfit, incomeSum),
    ProfitWithdrawal: profitWithdrawalCategories,
    ProfitWithdrawalSum: sumCategoryAmounts(profitWithdrawalCategories),
    RetainedEarnings: retainedEarnings,
  };
};

const mapOzonIncomeCategories = (
  report: OzonIncomeStatement,
  expectedSum: number,
) => {
  const categories: CategoryData[] = [];

  appendCategory(
    categories,
    createCategory("Продажи Ozon", pickNumber(report.sales, report.Sales)),
  );
  appendCategory(
    categories,
    createCategory(
      "Возвраты Ozon",
      -pickNumber(report.returns, report.Returns),
    ),
  );

  return reconcileCategoryList(
    categories,
    expectedSum,
    "Корректировка выручки Ozon",
  );
};

const mapOzonDirectExpenseCategories = (report: OzonIncomeStatement) => {
  const categories: CategoryData[] = [];
  const commissionChildren: CategoryData[] = [];

  appendCategory(
    commissionChildren,
    createCategory(
      "Комиссия продаж",
      pickNumber(report.salesCommission, report.SalesCommission),
    ),
  );
  appendCategory(
    commissionChildren,
    createCategory(
      "Комиссия возвратов",
      pickNumber(report.returnsCommission, report.ReturnsCommission),
    ),
  );
  appendCategory(
    categories,
    createCategory(
      "Комиссия Ozon",
      sumCategoryAmounts(commissionChildren),
      commissionChildren,
    ),
  );

  const standardFeeChildren: CategoryData[] = [];
  appendCategory(
    standardFeeChildren,
    createCategory(
      "Тариф продаж",
      pickNumber(report.salesStandartFee, report.SalesStandartFee),
    ),
  );
  appendCategory(
    standardFeeChildren,
    createCategory(
      "Тариф возвратов",
      pickNumber(report.returnsStandartFee, report.ReturnsStandartFee),
    ),
  );
  appendCategory(
    categories,
    createCategory(
      "Стандартные услуги Ozon",
      sumCategoryAmounts(standardFeeChildren),
      standardFeeChildren,
    ),
  );

  const costPrice = chooseResolvedAmount(
    pickNumber(report.costPriceRealization, report.CostPriceRealization),
    pickNumber(report.costPriceTransactions, report.CostPriceTransactions),
  );
  appendCategory(categories, createCategory("Себестоимость", costPrice));

  pickArray(report.operationTotalsByType, report.OperationTotalsByType).forEach(
    (operation) => {
      appendCategory(
        categories,
        createCategory(
          pickMaybeText(
            operation.operationTypeName,
            operation.OperationTypeName,
          ) ||
            pickMaybeText(operation.operationType, operation.OperationType) ||
            "Операции Ozon",
          pickNumber(operation.totalAmount, operation.TotalAmount),
        ),
      );
    },
  );

  const serviceChildren: CategoryData[] = [];
  pickArray(report.serviceTotalsByType, report.ServiceTotalsByType).forEach(
    (service) => {
      appendCategory(
        serviceChildren,
        createCategory(
          pickMaybeText(service.serviceTypeName, service.ServiceTypeName) ||
            "Услуга Ozon",
          pickNumber(service.totalAmount, service.TotalAmount),
        ),
      );
    },
  );
  appendCategory(
    categories,
    createCategory(
      "Сервисы Ozon",
      sumCategoryAmounts(serviceChildren),
      serviceChildren,
    ),
  );

  return categories;
};

const getOzonReportRowCode = (row: OzonIncomeStatementReportRow) =>
  pickText(row.code, row.Code);

const getOzonReportRowName = (row: OzonIncomeStatementReportRow) =>
  pickText(row.name, row.Name);

const getOzonReportRowSortOrder = (row: OzonIncomeStatementReportRow) =>
  pickNumber(row.sortOrder, row.SortOrder);

const getOzonReportRowAmount = (row: OzonIncomeStatementReportRow) =>
  pickNumber(row.amount, row.Amount);

const sortOzonReportRows = (rows: OzonIncomeStatementReportRow[]) =>
  [...rows].sort(
    (left, right) =>
      getOzonReportRowSortOrder(left) - getOzonReportRowSortOrder(right),
  );

const mapOzonReportRowsToCategories = (
  rows: OzonIncomeStatementReportRow[],
  options: {
    skipCodes?: string[];
    childrenByName?: Map<string, CategoryData[]>;
  } = {},
) => {
  const skipCodes = new Set(options.skipCodes ?? []);
  const categories: CategoryData[] = [];

  sortOzonReportRows(rows).forEach((row) => {
    const code = getOzonReportRowCode(row);

    if (skipCodes.has(code)) {
      return;
    }

    const name = getOzonReportRowName(row);
    const children = options.childrenByName?.get(name) ?? [];

    appendCategory(
      categories,
      createCategory(name, getOzonReportRowAmount(row), children),
    );
  });

  return categories;
};

const mapOzonServiceGroupChildren = (
  serviceGroups: OzonIncomeStatementServiceGroup[],
) => {
  const childrenByName = new Map<string, CategoryData[]>();

  serviceGroups.forEach((group) => {
    const name = pickText(group.name, group.Name);
    const rows = pickArray(group.rows, group.Rows);

    if (!name || rows.length === 0) {
      return;
    }

    childrenByName.set(name, mapOzonReportRowsToCategories(rows));
  });

  return childrenByName;
};

const mapOzonReport = (entry: OzonIncomeStatementGroup): PnLReportData => {
  const report = entry.report ?? entry.Report ?? ({} as OzonIncomeStatement);
  const revenueRows = pickArray(report.revenueRows, report.RevenueRows);
  const directExpenseRows = pickArray(
    report.directExpenseRows,
    report.DirectExpenseRows,
  );
  const hasStructuredRows =
    revenueRows.length > 0 || directExpenseRows.length > 0;
  const incomeSum = chooseResolvedAmount(
    pickNumber(report.actualSales, report.ActualSales),
    chooseResolvedAmount(
      pickNumber(report.saledAmount, report.SaledAmount),
      pickNumber(report.sales, report.Sales) -
        pickNumber(report.returns, report.Returns),
    ),
  );
  const incomeCategories = hasStructuredRows
    ? mapOzonReportRowsToCategories(revenueRows)
    : mapOzonIncomeCategories(report, incomeSum);
  const serviceGroupChildren = mapOzonServiceGroupChildren(
    pickArray(report.marketplaceServiceGroups, report.MarketplaceServiceGroups),
  );
  const directExpenseCategories = hasStructuredRows
    ? mapOzonReportRowsToCategories(directExpenseRows, {
        skipCodes: ["direct_expenses_total"],
        childrenByName: serviceGroupChildren,
      })
    : mapOzonDirectExpenseCategories(report);
  const directExpensesSum = chooseResolvedAmount(
    pickNumber(report.directExpensesTotal, report.DirectExpensesTotal),
    sumCategoryAmounts(directExpenseCategories),
  );
  const profitBase = hasStructuredRows
    ? chooseResolvedAmount(
        pickNumber(report.sellerAccrualIncome, report.SellerAccrualIncome),
        incomeSum,
      )
    : incomeSum;
  const grossProfit = profitBase - directExpensesSum;

  const otherIncomeCategories: CategoryData[] = [];
  const otherExpenseCategories: CategoryData[] = [];

  if (!hasStructuredRows) {
    appendCategory(
      otherIncomeCategories,
      createCategory(
        "Бонусы продаж Ozon",
        pickNumber(report.salesBonuses, report.SalesBonuses),
      ),
    );
    appendCategory(
      otherExpenseCategories,
      createCategory(
        "Бонусы возвратов Ozon",
        pickNumber(report.returnBonuses, report.ReturnBonuses),
      ),
    );
  }

  const otherIncomeSum = sumCategoryAmounts(otherIncomeCategories);
  const otherExpenseSum = sumCategoryAmounts(otherExpenseCategories);
  const netProfit = grossProfit + otherIncomeSum - otherExpenseSum;

  return {
    Income: incomeCategories,
    IncomeSum: incomeSum,
    DirectExpenses: directExpenseCategories,
    DirectExpensesSum: directExpensesSum,
    GrossProfitSum: grossProfit,
    GrossProfitMargin: calculateMargin(grossProfit, incomeSum),
    IndirectExpense: [],
    IndirectExpenseSum: 0,
    OperatingProfitSum: grossProfit,
    OperatingProfitMargin: calculateMargin(grossProfit, incomeSum),
    OtherIncome: otherIncomeCategories,
    OtherIncomeSum: otherIncomeSum,
    OtherExpense: otherExpenseCategories,
    OtherExpenseSum: otherExpenseSum,
    NetProfitSum: netProfit,
    NetProfitMargin: calculateMargin(netProfit, incomeSum),
    ProfitWithdrawal: [],
    ProfitWithdrawalSum: 0,
    RetainedEarnings: netProfit,
  };
};

const unwrapWildberriesEntries = (
  payload: unknown,
): SalesAnalyticsResponse[] | null => {
  if (Array.isArray(payload)) {
    return payload as SalesAnalyticsResponse[];
  }

  if (!payload || typeof payload !== "object") {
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
    "items",
    "Items",
  ]) {
    const nested = unwrapWildberriesEntries(record[key]);

    if (nested) {
      return nested;
    }
  }

  return null;
};

const unwrapOzonIncomeStatementGroups = (
  payload: unknown,
): OzonIncomeStatementGroup[] | null => {
  if (Array.isArray(payload)) {
    return payload as OzonIncomeStatementGroup[];
  }

  if (!payload || typeof payload !== "object") {
    return null;
  }

  const record = payload as Record<string, unknown>;
  const periodStart = record.periodStart ?? record.PeriodStart;

  if (typeof periodStart === "string" && (record.report || record.Report)) {
    return [payload as OzonIncomeStatementGroup];
  }

  for (const key of [
    "data",
    "Data",
    "result",
    "Result",
    "payload",
    "Payload",
    "items",
    "Items",
  ]) {
    const nested = unwrapOzonIncomeStatementGroups(record[key]);

    if (nested) {
      return nested;
    }
  }

  return null;
};

export function getProfitAndLossMethodLabel(
  reportMethod: ProfitAndLossReportMethod,
) {
  switch (reportMethod) {
    case "cash":
      return "Кассовый метод";
    case "accrual":
      return "Метод начисления";
    case "wildberries":
      return "Wildberries";
    case "ozon":
      return "Ozon";
    default:
      return "ОПиУ";
  }
}

export function sumProfitAndLossReports(
  rows: ProfitAndLossRow[],
): PnLReportData {
  const orderedRows = [...rows].sort((left, right) =>
    left.JournalPnLDate.localeCompare(right.JournalPnLDate),
  );
  const lastReport = orderedRows.at(-1)?.JournalPnLReport;

  const total = orderedRows.reduce<PnLReportData>(
    (accumulator, row) => {
      const report = row.JournalPnLReport;

      return {
        Income: mergeCategoryLists(accumulator.Income, report.Income),
        IncomeSum: accumulator.IncomeSum + report.IncomeSum,
        DirectExpenses: mergeCategoryLists(
          accumulator.DirectExpenses,
          report.DirectExpenses,
        ),
        DirectExpensesSum:
          accumulator.DirectExpensesSum + report.DirectExpensesSum,
        GrossProfitSum: accumulator.GrossProfitSum + report.GrossProfitSum,
        GrossProfitMargin: 0,
        IndirectExpense: mergeCategoryLists(
          accumulator.IndirectExpense,
          report.IndirectExpense,
        ),
        IndirectExpenseSum:
          accumulator.IndirectExpenseSum + report.IndirectExpenseSum,
        OperatingProfitSum:
          accumulator.OperatingProfitSum + report.OperatingProfitSum,
        OperatingProfitMargin: 0,
        OtherIncome: mergeCategoryLists(
          accumulator.OtherIncome,
          report.OtherIncome,
        ),
        OtherIncomeSum: accumulator.OtherIncomeSum + report.OtherIncomeSum,
        OtherExpense: mergeCategoryLists(
          accumulator.OtherExpense,
          report.OtherExpense,
        ),
        OtherExpenseSum: accumulator.OtherExpenseSum + report.OtherExpenseSum,
        NetProfitSum: accumulator.NetProfitSum + report.NetProfitSum,
        NetProfitMargin: 0,
        ProfitWithdrawal: mergeCategoryLists(
          accumulator.ProfitWithdrawal,
          report.ProfitWithdrawal,
        ),
        ProfitWithdrawalSum:
          accumulator.ProfitWithdrawalSum + report.ProfitWithdrawalSum,
        RetainedEarnings: report.RetainedEarnings,
      };
    },
    {
      ...emptyProfitAndLossSummary,
      Income: [],
      DirectExpenses: [],
      IndirectExpense: [],
      OtherIncome: [],
      OtherExpense: [],
      ProfitWithdrawal: [],
    },
  );

  return {
    ...total,
    GrossProfitMargin: calculateMargin(total.GrossProfitSum, total.IncomeSum),
    OperatingProfitMargin: calculateMargin(
      total.OperatingProfitSum,
      total.IncomeSum,
    ),
    NetProfitMargin: calculateMargin(total.NetProfitSum, total.IncomeSum),
    RetainedEarnings: lastReport?.RetainedEarnings ?? 0,
  };
}

export function normalizeJournalProfitAndLossPayload(
  payload: JournalApiPayload,
): NormalizedProfitAndLossPayload {
  return {
    PnLReportTotal: mapJournalReport(
      payload.pnLReportTotal ?? payload.PnLReportTotal,
    ),
    MonthlyReports: pickArray(
      payload.monthlyReports,
      payload.MonthlyReports,
    ).map((month) => ({
      JournalPnLDate: pickText(month.journalPnLDate, month.JournalPnLDate),
      JournalPnLReport: mapJournalReport(
        month.journalPnLReport ?? month.JournalPnLReport,
      ),
    })),
  };
}

export function normalizeWildberriesProfitAndLossPayload(
  payload: unknown,
): NormalizedProfitAndLossPayload {
  const entries = unwrapWildberriesEntries(payload) ?? [];
  const monthlyReports = entries
    .map((entry) => ({
      JournalPnLDate: pickText(entry.dateFrom),
      JournalPnLReport: mapWildberriesReport(entry),
    }))
    .filter((entry) => entry.JournalPnLDate.length > 0)
    .sort((left, right) =>
      left.JournalPnLDate.localeCompare(right.JournalPnLDate),
    );

  return {
    MonthlyReports: monthlyReports,
    PnLReportTotal: sumProfitAndLossReports(monthlyReports),
  };
}

export function normalizeOzonProfitAndLossPayload(
  payload: unknown,
): NormalizedProfitAndLossPayload {
  const entries = unwrapOzonIncomeStatementGroups(payload) ?? [];
  const monthlyReports = entries
    .map((entry) => ({
      JournalPnLDate: pickText(entry.periodStart, entry.PeriodStart).slice(
        0,
        7,
      ),
      JournalPnLReport: mapOzonReport(entry),
    }))
    .filter((entry) => entry.JournalPnLDate.length > 0)
    .sort((left, right) =>
      left.JournalPnLDate.localeCompare(right.JournalPnLDate),
    );

  return {
    MonthlyReports: monthlyReports,
    PnLReportTotal: sumProfitAndLossReports(monthlyReports),
  };
}

export async function fetchProfitAndLossWithDate(
  dateFrom: string,
  dateTo: string,
): Promise<NormalizedProfitAndLossPayload> {
  const response = await fetch(`/api/opiu/${dateFrom}/${dateTo}`, {
    method: "GET",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Не удалось получить данные по ОПиУ Wildberries (${response.status}). ${errorText}`.trim(),
    );
  }

  return normalizeWildberriesProfitAndLossPayload(await response.json());
}

export async function fetchOzonProfitAndLossWithDate(
  dateFrom: string,
  dateTo: string,
): Promise<NormalizedProfitAndLossPayload> {
  const response = await fetch(`/api/opiuOzon/${dateFrom}/${dateTo}`, {
    method: "GET",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Не удалось получить данные по ОПиУ Ozon (${response.status}). ${errorText}`.trim(),
    );
  }

  return normalizeOzonProfitAndLossPayload(await response.json());
}
