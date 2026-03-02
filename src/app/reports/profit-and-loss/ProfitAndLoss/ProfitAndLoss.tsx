"use client";

import { useEffect, useState } from "react";
import { TreeNode } from "primereact/treenode";
import { Card } from "@/components/ui/card";
import { cloneDeep } from "lodash";

import ProfitAndLossTable from "@/components/Tables/ProfitAndLoss/ProfitAndLossTable";
import { initData, months } from "../data/initData";
import { PeriodSelector } from "../PeriodSelector/PeriodSelector";
import { fetchProfitAndLossCash, fetchProfitAndLossAccrual } from "@/lib/journalPnL";

/* ================= TYPES ================= */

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

interface MockDataItem {
  JournalPnLDate: string;
  JournalPnLReport: PnLReportData;
}


/* ================= HELPERS ================= */

const parseDateFrom = (date: string) => {
  const [year, month] = date.split("-");
  return `${months[month as keyof typeof months]} ${year}`;
};


const constructColumns = (data: MockDataItem[]) => [
  ...data.map((el) => parseDateFrom(el.JournalPnLDate)),
  "Итого",
];
const mergeCategories = (
  parentNode: TreeNode,
  categories: CategoryData[] | undefined,
  dateKey: string
) => {
  if (!Array.isArray(categories)) return;

  categories.forEach((cat) => {
    if (!parentNode.children) parentNode.children = [];

    // ищем существующую ноду
    let existingNode = parentNode.children.find(
      (child) => child.data?.expense === cat.CategoryName
    );

    // если нет — создаем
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



/* ================= TABLE BUILDER ================= */

const constructDataForTable = (data: MockDataItem[], totalReportParam?: Partial<PnLReportData>) => {
  const result: TreeNode[] = cloneDeep(initData);

  const findNode = (id: string) =>
    result.find((node) => node.id === id);

  for (const obj of data) {
    const dateKey = parseDateFrom(obj.JournalPnLDate);
    const report = obj.JournalPnLReport;

    const setVal = (nodeId: string, value?: number) => {
      const node = findNode(nodeId);
      if (node) node.data[dateKey] = value ?? 0;
    };

    /* ================= INCOME ================= */

    const incomeNode = findNode("income");
    if (incomeNode)
      mergeCategories(incomeNode, report.Income, dateKey);

    setVal("income", report.IncomeSum);

    /* ================= DIRECT ================= */

    const directNode = findNode("directExpenses");
    if (directNode)
      mergeCategories(directNode, report.DirectExpenses, dateKey);

    setVal("directExpenses", report.DirectExpensesSum);

    /* ================= GROSS ================= */

    setVal("grossProfit", report.GrossProfitSum);
    setVal("grossProfitMargin", report.GrossProfitMargin);

    /* ================= INDIRECT ================= */

    const indirectNode = findNode("indirectExpenses");
    if (indirectNode)
      mergeCategories(indirectNode, report.IndirectExpense, dateKey);

    setVal("indirectExpenses", report.IndirectExpenseSum);

    /* ================= OPERATING ================= */

    setVal("operatingProfit", report.OperatingProfitSum);
    setVal("operatingProfitMargin", report.OperatingProfitMargin);

    /* ================= OTHER ================= */

    const otherIncomeNode = findNode("otherIncome");
    if (otherIncomeNode)
      mergeCategories(otherIncomeNode, report.OtherIncome, dateKey);

    setVal("otherIncome", report.OtherIncomeSum);

    const otherExpenseNode = findNode("otherExpense");
    if (otherExpenseNode)
      mergeCategories(otherExpenseNode, report.OtherExpense, dateKey);

    setVal("otherExpense", report.OtherExpenseSum);

    /* ================= NET ================= */

    setVal("netProfit", report.NetProfitSum);
    setVal("netProfitMargin", report.NetProfitMargin);

    /* ================= WITHDRAWAL ================= */

    const withdrawalNode = findNode("profitWithdrawal");
    if (withdrawalNode)
      mergeCategories(withdrawalNode, report.ProfitWithdrawal, dateKey);

    setVal("profitWithdrawal", report.ProfitWithdrawalSum);

    /* ================= RETAINED ================= */

    setVal("retainedEarnings", report.RetainedEarnings);
  }

  // Добавляем итоги
  const totalKey = "Итого";
  const setTotalVal = (nodeId: string, value?: number) => {
    const node = findNode(nodeId);
    if (node) node.data[totalKey] = value ?? 0;
  };

  const totalReport: Partial<PnLReportData> = totalReportParam ?? {};

  // Заполняем итоги используя PnLReportTotal
  const incomeNode = findNode("income");
  if (incomeNode && totalReport.Income) {
    mergeCategories(incomeNode, totalReport.Income, totalKey);
  }
  setTotalVal("income", totalReport.IncomeSum);

  const directNode = findNode("directExpenses");
  if (directNode && totalReport.DirectExpenses) {
    mergeCategories(directNode, totalReport.DirectExpenses, totalKey);
  }
  setTotalVal("directExpenses", totalReport.DirectExpensesSum);

  setTotalVal("grossProfit", totalReport.GrossProfitSum);
  setTotalVal("grossProfitMargin", totalReport.GrossProfitMargin);

  const indirectNode = findNode("indirectExpenses");
  if (indirectNode && totalReport.IndirectExpense) {
    mergeCategories(indirectNode, totalReport.IndirectExpense, totalKey);
  }
  setTotalVal("indirectExpenses", totalReport.IndirectExpenseSum);

  setTotalVal("operatingProfit", totalReport.OperatingProfitSum);
  setTotalVal("operatingProfitMargin", totalReport.OperatingProfitMargin);

  const otherIncomeNode = findNode("otherIncome");
  if (otherIncomeNode && totalReport.OtherIncome) {
    mergeCategories(otherIncomeNode, totalReport.OtherIncome, totalKey);
  }
  setTotalVal("otherIncome", totalReport.OtherIncomeSum);

  const otherExpenseNode = findNode("otherExpense");
  if (otherExpenseNode && totalReport.OtherExpense) {
    mergeCategories(otherExpenseNode, totalReport.OtherExpense, totalKey);
  }
  setTotalVal("otherExpense", totalReport.OtherExpenseSum);

  setTotalVal("netProfit", totalReport.NetProfitSum);
  setTotalVal("netProfitMargin", totalReport.NetProfitMargin);

  const withdrawalNode = findNode("profitWithdrawal");
  if (withdrawalNode && totalReport.ProfitWithdrawal) {
    mergeCategories(withdrawalNode, totalReport.ProfitWithdrawal, totalKey);
  }
  setTotalVal("profitWithdrawal", totalReport.ProfitWithdrawalSum);

  setTotalVal("retainedEarnings", totalReport.RetainedEarnings);

  return result;
};

const getLastSixFullMonthsRange = () => {
  const now = new Date();

  // последний день предыдущего месяца
  const end = new Date(now.getFullYear(), now.getMonth(), 0);

  // первый день 6 месяцев назад
  const start = new Date(now.getFullYear(), now.getMonth() - 6, 1);

  return {
    dateFrom: start,
    dateTo: end,
  };
};


/* ================= COMPONENT ================= */

export default function ProfitAndLoss() {
  const [nodes, setNodes] = useState<TreeNode[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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


  const handlePeriodSubmit = async (period: { dateFrom: Date; dateTo: Date; reportType: "cash" | "accrual" }) => {
    setError(null);
    const fromStr = period.dateFrom.toISOString().slice(0, 10);
    const toStr = period.dateTo.toISOString().slice(0, 10);
    setLoading(true);
    try {
      let mapped;
      if (period.reportType === "cash") {
        mapped = await fetchProfitAndLossCash(fromStr, toStr);
      } else {
        mapped = await fetchProfitAndLossAccrual(fromStr, toStr);
      }
      setNodes(constructDataForTable(mapped.MonthlyReports, mapped.PnLReportTotal));
      setColumns(constructColumns(mapped.MonthlyReports));
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить данные отчёта");
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="space-y-4 text-xl">
      <PeriodSelector onSubmit={handlePeriodSubmit} />

      <Card className="p-6 border shadow-sm rounded-none space-y-6">
        {loading && (
          <div className="text-center py-6 text-slate-600">
            Обновляем данные отчёта...
          </div>
        )}
        {error && <div className="text-rose-600">{error}</div>}
        <ProfitAndLossTable nodes={nodes} columns={columns} />
      </Card>
    </div>
  );
}
