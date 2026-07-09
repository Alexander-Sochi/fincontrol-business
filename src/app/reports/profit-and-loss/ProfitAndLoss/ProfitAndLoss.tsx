"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TreeNode } from "primereact/treenode";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CirclePercent,
  FileSpreadsheet,
  Layers,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Loader from "@/components/LoaderForTables/Loader";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import ProfitAndLossTable from "@/components/Tables/ProfitAndLoss/ProfitAndLossTable";
import {
  fetchProfitAndLossAccrual,
  fetchProfitAndLossCash,
} from "@/lib/journalPnL";
import {
  emptyProfitAndLossSummary,
  fetchOzonProfitAndLossWithDate,
  fetchProfitAndLossWithDate,
  getProfitAndLossMethodLabel,
  type CategoryData,
  type NormalizedProfitAndLossPayload,
  type PnLReportData,
  type ProfitAndLossReportMethod,
  type ProfitAndLossRow,
} from "@/lib/profitAndLoss";
import { exportProfitAndLossReportToExcel } from "@/lib/profitAndLossExcelExport";
import { formatCurrency } from "@/lib/utils";

import { initData } from "../data/initData";
import { PeriodSelector } from "../PeriodSelector/PeriodSelector";

interface ReportPeriodState {
  dateFrom: Date;
  dateTo: Date;
  reportType: ProfitAndLossReportMethod;
}

interface ReportColumn {
  field: string;
  header: string;
  isTotal?: boolean;
}

const TOTAL_COLUMN_FIELD = "__total";
const TOTAL_COLUMN_LABEL = "Итого";

const cloneTreeNodes = (nodes: TreeNode[]): TreeNode[] =>
  nodes.map((node) => ({
    ...node,
    data:
      node.data && typeof node.data === "object" && !Array.isArray(node.data)
        ? { ...node.data }
        : node.data,
    children: node.children ? cloneTreeNodes(node.children) : node.children,
  }));

const formatMonthLabel = (date: string) => {
  const [year, month] = date.split("-");
  return `${month}.${year}`;
};

const constructColumns = (data: ProfitAndLossRow[]): ReportColumn[] => [
  ...data.map((row) => ({
    field: row.JournalPnLDate,
    header: formatMonthLabel(row.JournalPnLDate),
  })),
  {
    field: TOTAL_COLUMN_FIELD,
    header: TOTAL_COLUMN_LABEL,
    isTotal: true,
  },
];

const mergeCategories = (
  parentNode: TreeNode,
  categories: CategoryData[] | undefined,
  fieldKey: string,
) => {
  if (!Array.isArray(categories)) {
    return;
  }

  categories.forEach((category) => {
    if (!parentNode.children) {
      parentNode.children = [];
    }

    let existingNode = parentNode.children.find(
      (child) => child.data?.expense === category.CategoryName,
    );

    if (!existingNode) {
      existingNode = {
        id: `${parentNode.id}-${category.CategoryName}`,
        key: `${parentNode.id}-${category.CategoryName}`,
        data: {
          expense: category.CategoryName,
        },
        children: [],
      };

      parentNode.children.push(existingNode);
    }

    existingNode.data[fieldKey] = category.PaymentSum ?? 0;
    mergeCategories(existingNode, category.SubCategories, fieldKey);
  });
};

const constructDataForTable = (
  data: ProfitAndLossRow[],
  totalReportParam?: Partial<PnLReportData>,
) => {
  const result = cloneTreeNodes(initData);
  const findNode = (id: string) => result.find((node) => node.id === id);

  for (const reportRow of data) {
    const fieldKey = reportRow.JournalPnLDate;
    const report = reportRow.JournalPnLReport;

    const setValue = (nodeId: string, value?: number) => {
      const node = findNode(nodeId);
      if (node) {
        node.data[fieldKey] = value ?? 0;
      }
    };

    const incomeNode = findNode("income");
    if (incomeNode) {
      mergeCategories(incomeNode, report.Income, fieldKey);
    }
    setValue("income", report.IncomeSum);

    const directExpensesNode = findNode("directExpenses");
    if (directExpensesNode) {
      mergeCategories(directExpensesNode, report.DirectExpenses, fieldKey);
    }
    setValue("directExpenses", report.DirectExpensesSum);

    setValue("grossProfit", report.GrossProfitSum);
    setValue("grossProfitMargin", report.GrossProfitMargin);

    const indirectExpensesNode = findNode("indirectExpenses");
    if (indirectExpensesNode) {
      mergeCategories(indirectExpensesNode, report.IndirectExpense, fieldKey);
    }
    setValue("indirectExpenses", report.IndirectExpenseSum);

    setValue("operatingProfit", report.OperatingProfitSum);
    setValue("operatingProfitMargin", report.OperatingProfitMargin);

    const otherIncomeNode = findNode("otherIncome");
    if (otherIncomeNode) {
      mergeCategories(otherIncomeNode, report.OtherIncome, fieldKey);
    }
    setValue("otherIncome", report.OtherIncomeSum);

    const otherExpenseNode = findNode("otherExpense");
    if (otherExpenseNode) {
      mergeCategories(otherExpenseNode, report.OtherExpense, fieldKey);
    }
    setValue("otherExpense", report.OtherExpenseSum);

    setValue("netProfit", report.NetProfitSum);
    setValue("netProfitMargin", report.NetProfitMargin);

    const profitWithdrawalNode = findNode("profitWithdrawal");
    if (profitWithdrawalNode) {
      mergeCategories(profitWithdrawalNode, report.ProfitWithdrawal, fieldKey);
    }
    setValue("profitWithdrawal", report.ProfitWithdrawalSum);

    setValue("retainedEarnings", report.RetainedEarnings);
  }

  const totalReport: Partial<PnLReportData> = totalReportParam ?? {};
  const setTotalValue = (nodeId: string, value?: number) => {
    const node = findNode(nodeId);
    if (node) {
      node.data[TOTAL_COLUMN_FIELD] = value ?? 0;
    }
  };

  const incomeNode = findNode("income");
  if (incomeNode && totalReport.Income) {
    mergeCategories(incomeNode, totalReport.Income, TOTAL_COLUMN_FIELD);
  }
  setTotalValue("income", totalReport.IncomeSum);

  const directExpensesNode = findNode("directExpenses");
  if (directExpensesNode && totalReport.DirectExpenses) {
    mergeCategories(
      directExpensesNode,
      totalReport.DirectExpenses,
      TOTAL_COLUMN_FIELD,
    );
  }
  setTotalValue("directExpenses", totalReport.DirectExpensesSum);

  setTotalValue("grossProfit", totalReport.GrossProfitSum);
  setTotalValue("grossProfitMargin", totalReport.GrossProfitMargin);

  const indirectExpensesNode = findNode("indirectExpenses");
  if (indirectExpensesNode && totalReport.IndirectExpense) {
    mergeCategories(
      indirectExpensesNode,
      totalReport.IndirectExpense,
      TOTAL_COLUMN_FIELD,
    );
  }
  setTotalValue("indirectExpenses", totalReport.IndirectExpenseSum);

  setTotalValue("operatingProfit", totalReport.OperatingProfitSum);
  setTotalValue("operatingProfitMargin", totalReport.OperatingProfitMargin);

  const otherIncomeNode = findNode("otherIncome");
  if (otherIncomeNode && totalReport.OtherIncome) {
    mergeCategories(
      otherIncomeNode,
      totalReport.OtherIncome,
      TOTAL_COLUMN_FIELD,
    );
  }
  setTotalValue("otherIncome", totalReport.OtherIncomeSum);

  const otherExpenseNode = findNode("otherExpense");
  if (otherExpenseNode && totalReport.OtherExpense) {
    mergeCategories(
      otherExpenseNode,
      totalReport.OtherExpense,
      TOTAL_COLUMN_FIELD,
    );
  }
  setTotalValue("otherExpense", totalReport.OtherExpenseSum);

  setTotalValue("netProfit", totalReport.NetProfitSum);
  setTotalValue("netProfitMargin", totalReport.NetProfitMargin);

  const profitWithdrawalNode = findNode("profitWithdrawal");
  if (profitWithdrawalNode && totalReport.ProfitWithdrawal) {
    mergeCategories(
      profitWithdrawalNode,
      totalReport.ProfitWithdrawal,
      TOTAL_COLUMN_FIELD,
    );
  }
  setTotalValue("profitWithdrawal", totalReport.ProfitWithdrawalSum);
  setTotalValue("retainedEarnings", totalReport.RetainedEarnings);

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

const formatDateForApi = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;

const formatPeriodLabel = (period: ReportPeriodState | null) => {
  if (!period) {
    return "Последние 6 полных месяцев";
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatRange(period.dateFrom, period.dateTo);
};

const loadProfitAndLossData = async (
  reportType: ProfitAndLossReportMethod,
  dateFrom: string,
  dateTo: string,
): Promise<NormalizedProfitAndLossPayload> => {
  if (reportType === "cash") {
    return fetchProfitAndLossCash(dateFrom, dateTo);
  }

  if (reportType === "accrual") {
    return fetchProfitAndLossAccrual(dateFrom, dateTo);
  }

  if (reportType === "ozon") {
    return fetchOzonProfitAndLossWithDate(dateFrom, dateTo);
  }

  return fetchProfitAndLossWithDate(dateFrom, dateTo);
};

export default function ProfitAndLoss() {
  const [nodes, setNodes] = useState<TreeNode[]>([]);
  const [columns, setColumns] = useState<ReportColumn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<PnLReportData>(
    emptyProfitAndLossSummary,
  );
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

    void loadData();
  }, []);

  const handlePeriodSubmit = async (nextPeriod: ReportPeriodState) => {
    setError(null);
    setPeriod(nextPeriod);
    setLoading(true);

    const fromString = formatDateForApi(nextPeriod.dateFrom);
    const toString = formatDateForApi(nextPeriod.dateTo);

    try {
      const mapped = await loadProfitAndLossData(
        nextPeriod.reportType,
        fromString,
        toString,
      );
      const monthlyReports = [...mapped.MonthlyReports].sort((left, right) =>
        left.JournalPnLDate.localeCompare(right.JournalPnLDate),
      );

      setNodes(constructDataForTable(monthlyReports, mapped.PnLReportTotal));
      setColumns(constructColumns(monthlyReports));
      setSummary({
        ...emptyProfitAndLossSummary,
        ...mapped.PnLReportTotal,
      });
    } catch (submitError) {
      console.error(submitError);
      setError("Не удалось загрузить данные отчета");
      setNodes([]);
      setColumns([]);
      setSummary(emptyProfitAndLossSummary);
    } finally {
      setLoading(false);
    }
  };

  const periodLabel = useMemo(() => formatPeriodLabel(period), [period]);
  const reportTypeLabel = useMemo(
    () => getProfitAndLossMethodLabel(period?.reportType ?? "cash"),
    [period],
  );
  const detailedPeriodsCount = columns.filter(
    (column) => !column.isTotal,
  ).length;
  const defaultRange = getLastSixFullMonthsRange();
  const assistantQuery = new URLSearchParams({
    context: "profit-and-loss",
    dateFrom: formatDateForApi(period?.dateFrom ?? defaultRange.dateFrom),
    dateTo: formatDateForApi(period?.dateTo ?? defaultRange.dateTo),
    reportMethod: period?.reportType ?? "cash",
  }).toString();
  const isExportDisabled =
    loading || Boolean(error) || !nodes.length || !columns.length;

  const handleExport = async () => {
    try {
      await exportProfitAndLossReportToExcel({
        nodes,
        columns,
        summary,
        reportType: period?.reportType ?? "cash",
        reportTypeLabel,
        periodLabel,
        dateFrom: period?.dateFrom ?? defaultRange.dateFrom,
        dateTo: period?.dateTo ?? defaultRange.dateTo,
      });

      toast.success("ОПиУ скачан в Excel");
    } catch (exportError) {
      const message =
        exportError instanceof Error && exportError.message
          ? exportError.message
          : "Не удалось подготовить Excel-файл.";

      toast.error("Экспорт не выполнен", { description: message });
    }
  };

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

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          asChild
          variant="outline"
          className="h-10 rounded-2xl border-blue-200 bg-white/80 text-blue-900 shadow-sm hover:bg-blue-50 hover:text-blue-950"
        >
          <Link href={`/ai-financier?${assistantQuery}`}>
            <Sparkles className="mr-2 h-4 w-4" />
            Спросить AI по ОПиУ
          </Link>
        </Button>
      </div>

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
              <Button
                type="button"
                onClick={handleExport}
                disabled={isExportDisabled}
                className="h-9 rounded-2xl bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] px-3 text-[11px] font-semibold text-white shadow-[0_16px_30px_-24px_rgba(30,58,138,0.65)] hover:opacity-95"
              >
                <FileSpreadsheet className="mr-2 h-3.5 w-3.5" />
                Скачать Excel
              </Button>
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
              <Loader
                className="min-h-[240px]"
                variant="report"
                label="Загружаем ОПиУ"
                badge="Сборка ОПиУ"
                title="ОПиУ собирается дольше обычного"
                description="Сводим выручку, прямые расходы, операционную прибыль и итоговую рентабельность. Таблица обновится автоматически после расчета."
                pipeline="Прибыли и убытки"
                steps={["Выручка", "Расходы", "Прибыль"]}
              />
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
