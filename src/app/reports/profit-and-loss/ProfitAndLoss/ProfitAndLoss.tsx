"use client";

import { useEffect, useMemo, useState } from "react";
import { TreeNode } from "primereact/treenode";
import { cloneDeep } from "lodash";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CirclePercent,
  Layers,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import ProfitAndLossTable from "@/components/Tables/ProfitAndLoss/ProfitAndLossTable";
import { initData } from "../data/initData";
import { PeriodSelector } from "../PeriodSelector/PeriodSelector";
import {
  fetchProfitAndLossCash,
  fetchProfitAndLossAccrual,
} from "@/lib/journalPnL";
import { formatCurrency } from "@/lib/utils";

interface CategoryData {
  CategoryName: string;
  PaymentSum: number;
  SubCategories: CategoryData[];
}

interface PnLReportData {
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

interface ReportPeriodState {
  dateFrom: Date;
  dateTo: Date;
  reportType: "cash" | "accrual";
}

interface ReportRow {
  JournalPnLDate: string;
  JournalPnLReport: PnLReportData;
}

const TOTAL_COLUMN = "Итого";

const parseDateFrom = (date: string) => {
  const [year, month] = date.split("-");
  return new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
  }).format(new Date(Number(year), Number(month) - 1, 1));
};

const constructColumns = (data: ReportRow[]) => [
  ...data.map((el) => parseDateFrom(el.JournalPnLDate)),
  TOTAL_COLUMN,
];

const mergeCategories = (
  parentNode: TreeNode,
  categories: CategoryData[] | undefined,
  dateKey: string,
) => {
  if (!Array.isArray(categories)) return;

  categories.forEach((cat) => {
    if (!parentNode.children) parentNode.children = [];

    let existingNode = parentNode.children.find(
      (child) => child.data?.expense === cat.CategoryName,
    );

    if (!existingNode) {
      existingNode = {
        id: `${parentNode.id}-${cat.CategoryName}`,
        key: `${parentNode.id}-${cat.CategoryName}`,
        data: {
          expense: cat.CategoryName,
        },
        children: [],
      };

      parentNode.children.push(existingNode);
    }

    existingNode.data[dateKey] = cat.PaymentSum ?? 0;
    mergeCategories(existingNode, cat.SubCategories, dateKey);
  });
};

const constructDataForTable = (
  data: ReportRow[],
  totalReportParam?: Partial<PnLReportData>,
) => {
  const result: TreeNode[] = cloneDeep(initData);

  const findNode = (id: string) => result.find((node) => node.id === id);

  for (const obj of data) {
    const dateKey = parseDateFrom(obj.JournalPnLDate);
    const report = obj.JournalPnLReport;

    const setVal = (nodeId: string, value?: number) => {
      const node = findNode(nodeId);
      if (node) node.data[dateKey] = value ?? 0;
    };

    const incomeNode = findNode("income");
    if (incomeNode) mergeCategories(incomeNode, report.Income, dateKey);
    setVal("income", report.IncomeSum);

    const directNode = findNode("directExpenses");
    if (directNode) {
      mergeCategories(directNode, report.DirectExpenses, dateKey);
    }
    setVal("directExpenses", report.DirectExpensesSum);

    setVal("grossProfit", report.GrossProfitSum);
    setVal("grossProfitMargin", report.GrossProfitMargin);

    const indirectNode = findNode("indirectExpenses");
    if (indirectNode) {
      mergeCategories(indirectNode, report.IndirectExpense, dateKey);
    }
    setVal("indirectExpenses", report.IndirectExpenseSum);

    setVal("operatingProfit", report.OperatingProfitSum);
    setVal("operatingProfitMargin", report.OperatingProfitMargin);

    const otherIncomeNode = findNode("otherIncome");
    if (otherIncomeNode) {
      mergeCategories(otherIncomeNode, report.OtherIncome, dateKey);
    }
    setVal("otherIncome", report.OtherIncomeSum);

    const otherExpenseNode = findNode("otherExpense");
    if (otherExpenseNode) {
      mergeCategories(otherExpenseNode, report.OtherExpense, dateKey);
    }
    setVal("otherExpense", report.OtherExpenseSum);

    setVal("netProfit", report.NetProfitSum);
    setVal("netProfitMargin", report.NetProfitMargin);

    const withdrawalNode = findNode("profitWithdrawal");
    if (withdrawalNode) {
      mergeCategories(withdrawalNode, report.ProfitWithdrawal, dateKey);
    }
    setVal("profitWithdrawal", report.ProfitWithdrawalSum);

    setVal("retainedEarnings", report.RetainedEarnings);
  }

  const totalReport: Partial<PnLReportData> = totalReportParam ?? {};
  const setTotalVal = (nodeId: string, value?: number) => {
    const node = findNode(nodeId);
    if (node) node.data[TOTAL_COLUMN] = value ?? 0;
  };

  const incomeNode = findNode("income");
  if (incomeNode && totalReport.Income) {
    mergeCategories(incomeNode, totalReport.Income, TOTAL_COLUMN);
  }
  setTotalVal("income", totalReport.IncomeSum);

  const directNode = findNode("directExpenses");
  if (directNode && totalReport.DirectExpenses) {
    mergeCategories(directNode, totalReport.DirectExpenses, TOTAL_COLUMN);
  }
  setTotalVal("directExpenses", totalReport.DirectExpensesSum);

  setTotalVal("grossProfit", totalReport.GrossProfitSum);
  setTotalVal("grossProfitMargin", totalReport.GrossProfitMargin);

  const indirectNode = findNode("indirectExpenses");
  if (indirectNode && totalReport.IndirectExpense) {
    mergeCategories(indirectNode, totalReport.IndirectExpense, TOTAL_COLUMN);
  }
  setTotalVal("indirectExpenses", totalReport.IndirectExpenseSum);

  setTotalVal("operatingProfit", totalReport.OperatingProfitSum);
  setTotalVal("operatingProfitMargin", totalReport.OperatingProfitMargin);

  const otherIncomeNode = findNode("otherIncome");
  if (otherIncomeNode && totalReport.OtherIncome) {
    mergeCategories(otherIncomeNode, totalReport.OtherIncome, TOTAL_COLUMN);
  }
  setTotalVal("otherIncome", totalReport.OtherIncomeSum);

  const otherExpenseNode = findNode("otherExpense");
  if (otherExpenseNode && totalReport.OtherExpense) {
    mergeCategories(otherExpenseNode, totalReport.OtherExpense, TOTAL_COLUMN);
  }
  setTotalVal("otherExpense", totalReport.OtherExpenseSum);

  setTotalVal("netProfit", totalReport.NetProfitSum);
  setTotalVal("netProfitMargin", totalReport.NetProfitMargin);

  const withdrawalNode = findNode("profitWithdrawal");
  if (withdrawalNode && totalReport.ProfitWithdrawal) {
    mergeCategories(withdrawalNode, totalReport.ProfitWithdrawal, TOTAL_COLUMN);
  }
  setTotalVal("profitWithdrawal", totalReport.ProfitWithdrawalSum);
  setTotalVal("retainedEarnings", totalReport.RetainedEarnings);

  return result;
};

const getLastSixFullMonthsRange = () => {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  const start = new Date(now.getFullYear(), now.getMonth() - 6, 1);

  return {
    dateFrom: start,
    dateTo: end,
  };
};

const formatPeriodLabel = (period: ReportPeriodState | null) => {
  if (!period) return "Последние 6 полных месяцев";

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatRange(period.dateFrom, period.dateTo);
};

const getReportTypeLabel = (reportType: "cash" | "accrual") =>
  reportType === "cash" ? "Кассовый метод" : "Метод начисления";

const emptySummary: PnLReportData = {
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

export default function ProfitAndLoss() {
  const [nodes, setNodes] = useState<TreeNode[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<PnLReportData>(emptySummary);
  const [period, setPeriod] = useState<ReportPeriodState | null>(null);

  useEffect(() => {
    const loadData = async () => {
      const { dateFrom, dateTo } = getLastSixFullMonthsRange();
      await handlePeriodSubmit({
        dateFrom,
        dateTo,
        reportType: "cash",
      });
    };

    loadData();
  }, []);

  const handlePeriodSubmit = async (nextPeriod: ReportPeriodState) => {
    setError(null);
    setPeriod(nextPeriod);
    setLoading(true);

    const fromStr = nextPeriod.dateFrom.toISOString().slice(0, 10);
    const toStr = nextPeriod.dateTo.toISOString().slice(0, 10);

    try {
      const mapped =
        nextPeriod.reportType === "cash"
          ? await fetchProfitAndLossCash(fromStr, toStr)
          : await fetchProfitAndLossAccrual(fromStr, toStr);

      setNodes(
        constructDataForTable(mapped.MonthlyReports, mapped.PnLReportTotal),
      );
      setColumns(constructColumns(mapped.MonthlyReports));
      setSummary({
        ...emptySummary,
        ...mapped.PnLReportTotal,
      });
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить данные отчета");
      setNodes([]);
      setColumns([]);
      setSummary(emptySummary);
    } finally {
      setLoading(false);
    }
  };

  const periodLabel = useMemo(() => formatPeriodLabel(period), [period]);
  const reportTypeLabel = useMemo(
    () => getReportTypeLabel(period?.reportType ?? "cash"),
    [period],
  );
  const detailedPeriodsCount = Math.max(columns.length - 1, 0);

  return (
    <div className="space-y-4">
      <ReportHero
        eyebrow="Отчет ОПиУ"
        title="Прибыли и убытки"
        description="Выручка, расходы и чистая прибыль компании в одном отчете."
        pills={
          <>
            <ReportPill
              icon={<Layers className="h-4 w-4" />}
              label={`Период: ${periodLabel}`}
            />
            <ReportPill
              icon={<CirclePercent className="h-4 w-4" />}
              label={reportTypeLabel}
              accent="blue"
            />
            <ReportPill
              icon={<BarChart3 className="h-4 w-4" />}
              label={`Колонок: ${detailedPeriodsCount || 0}`}
              accent="emerald"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Выручка"
          value={formatCurrency(summary.IncomeSum)}
          description={`Срез: ${periodLabel}`}
          icon={<ArrowUpRight className="h-5 w-5" />}
          tone="emerald"
        />
        <ReportMetricCard
          label="Прямые расходы"
          value={formatCurrency(summary.DirectExpensesSum)}
          description="Ключевая составляющая валовой прибыли"
          icon={<ArrowDownRight className="h-5 w-5" />}
          tone="rose"
        />
        <ReportMetricCard
          label="Чистая прибыль"
          value={formatCurrency(summary.NetProfitSum)}
          description={reportTypeLabel}
          icon={<BarChart3 className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Рентабельность"
          value={`${summary.NetProfitMargin.toFixed(1)} %`}
          description="Маржа по чистой прибыли за выбранный период"
          icon={<CirclePercent className="h-5 w-5" />}
          tone="amber"
        />
      </ReportMetricsGrid>

      <Card className="overflow-hidden rounded-[24px] border border-slate-200/70 bg-white/90 shadow-[0_24px_70px_-38px_rgba(15,23,42,0.3)]">
        <div className="border-b border-slate-200/70 bg-white/80 px-2.5 py-2 md:px-3">
          <PeriodSelector onSubmit={handlePeriodSubmit} />
        </div>

        <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.1),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-4 py-4 md:px-5">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                <BarChart3 className="h-3.5 w-3.5" />
                Структура PnL
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 md:text-xl">
                  Таблица прибыли и убытков
                </h3>
                <p className="mt-1 max-w-3xl text-[12px] leading-5 text-slate-500">
                  Анализируйте динамику по периодам и раскрывайте категории,
                  чтобы быстро увидеть, из чего складывается результат.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm">
                {reportTypeLabel}
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm">
                Периодов: {detailedPeriodsCount || 0}
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm">
                {periodLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-b from-slate-50 to-white p-2.5 md:p-3">
          <div className="rounded-[20px] border border-slate-200/80 bg-white/85 p-1.5 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.3)]">
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center text-sm text-slate-500">
                Обновляем данные отчета...
              </div>
            ) : error ? (
              <div className="flex min-h-[240px] items-center justify-center px-6 text-center text-sm font-medium text-rose-600">
                {error}
              </div>
            ) : (
              <ProfitAndLossTable nodes={nodes} columns={columns} />
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
