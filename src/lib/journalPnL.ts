import { toast } from "sonner";

type ApiCategory = {
  categoryName?: string;
  paymentSum?: unknown;
  subCategories?: ApiCategory[];
};

type CategoryData = {
  CategoryName: string;
  PaymentSum: number;
  SubCategories: CategoryData[];
};

type ApiReport = {
  income?: ApiCategory[];
  incomeSum?: unknown;

  directExpenses?: ApiCategory[];
  directExpensesSum?: unknown;

  grossProfitSum?: unknown;
  grossProfitMargin?: unknown;

  indirectExpense?: ApiCategory[];
  indirectExpenseSum?: unknown;

  operatingProfitSum?: unknown;
  operatingProfitMargin?: unknown;

  otherIncome?: ApiCategory[];
  otherIncomeSum?: unknown;

  otherExpense?: ApiCategory[];
  otherExpenseSum?: unknown;

  netProfitSum?: unknown;
  netProfitMargin?: unknown;

  profitWithdrawal?: ApiCategory[];
  profitWithdrawalSum?: unknown;

  retainedEarnings?: unknown;
};

type ApiMonthly = {
  journalPnLDate?: string;
  journalPnLReport?: ApiReport;
};

const toNumber = (v: unknown) => Number(v ?? 0);

const mapCategories = (cats: ApiCategory[] = []): CategoryData[] => {
  return cats.map((c) => ({
    CategoryName: c.categoryName ?? "",
    PaymentSum: toNumber(c.paymentSum),
    SubCategories: mapCategories(c.subCategories ?? []),
  }));
};

type PnLReportData = {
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
};

const mapReport = (r: ApiReport = {}): PnLReportData => ({
  Income: mapCategories(r.income ?? []),
  IncomeSum: toNumber(r.incomeSum),

  DirectExpenses: mapCategories(r.directExpenses ?? []),
  DirectExpensesSum: toNumber(r.directExpensesSum),

  GrossProfitSum: toNumber(r.grossProfitSum),
  GrossProfitMargin: toNumber(r.grossProfitMargin),

  IndirectExpense: mapCategories(r.indirectExpense ?? []),
  IndirectExpenseSum: toNumber(r.indirectExpenseSum),

  OperatingProfitSum: toNumber(r.operatingProfitSum),
  OperatingProfitMargin: toNumber(r.operatingProfitMargin),

  OtherIncome: mapCategories(r.otherIncome ?? []),
  OtherIncomeSum: toNumber(r.otherIncomeSum),

  OtherExpense: mapCategories(r.otherExpense ?? []),
  OtherExpenseSum: toNumber(r.otherExpenseSum),

  NetProfitSum: toNumber(r.netProfitSum),
  NetProfitMargin: toNumber(r.netProfitMargin),

  ProfitWithdrawal: mapCategories(r.profitWithdrawal ?? []),
  ProfitWithdrawalSum: toNumber(r.profitWithdrawalSum),

  RetainedEarnings: toNumber(r.retainedEarnings),
});

export const fetchProfitAndLossCash = async (dateFrom: string, dateTo: string) => {
  try {
    const url = `/api/journalPnL/GetCashMethodByDate?dateFrom=${dateFrom}&dateTo=${dateTo}`;
    const res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("JournalPnL fetch error:", res.status, text);
      throw new Error("Не удалось получить данные по ОПиУ.");
    }
    const payload: { pnLReportTotal?: ApiReport; monthlyReports?: ApiMonthly[] } = await res.json();
    return {
      PnLReportTotal: mapReport(payload.pnLReportTotal),
      MonthlyReports: (payload.monthlyReports ?? []).map((m) => ({
        JournalPnLDate: m.journalPnLDate ?? "",
        JournalPnLReport: mapReport(m.journalPnLReport),
      })),
    };
  } catch (error) {
    toast.error("Не удалось получить данные по ОПиУ.");
    console.error(error);
    throw error;
  }
};

export const fetchProfitAndLossAccrual = async (dateFrom: string, dateTo: string) => {
  try {
    const url = `/api/journalPnL/GetAccuralMethodByDate?dateFrom=${dateFrom}&dateTo=${dateTo}`;
    const res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("JournalPnL fetch error:", res.status, text);
      throw new Error("Не удалось получить данные по ОПиУ (метод начисления).");
    }
    const payload: { pnLReportTotal?: ApiReport; monthlyReports?: ApiMonthly[] } = await res.json();
    return {
      PnLReportTotal: mapReport(payload.pnLReportTotal),
      MonthlyReports: (payload.monthlyReports ?? []).map((m) => ({
        JournalPnLDate: m.journalPnLDate ?? "",
        JournalPnLReport: mapReport(m.journalPnLReport),
      })),
    };
  } catch (error) {
    toast.error("Не удалось получить данные по ОПиУ (метод начисления).");
    console.error(error);
    throw error;
  }
};
