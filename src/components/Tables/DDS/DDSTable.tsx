"use client";

import { useState, useEffect, type ReactNode } from "react";
import { TreeTable } from "primereact/treetable";
import { Column, ColumnBodyOptions } from "primereact/column";
import { TreeNode } from "primereact/treenode";
import { formatCurrency } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import Filters from "./Filters/Filters";
import {
  fetchDDSDataWithDate,
  fetchDDSDataByMonth,
  fetchDDSDataByYear,
  fetchDDSDataByAccount,
  fetchAccountsData,
  fetchAccountsBalance,
} from "@/lib/dds";
import DateRangeYearFilter from "@/components/DateRangeYear/DateRangeYearFilter";
import { toast } from "sonner";
import {
  AdditionalDataTransaction,
  DDSFilters,
  ActivityLabels,
  ActivityData,
  DDSData,
} from "@/types/types";
import "./DDS.css";
import Loader from "@/components/LoaderForTables/Loader";
import AccordionFilters from "@/components/AccordionFilters/AccordionFilters";

type TreeNodeData = {
  expense: string;
  [key: string]: string | number;
};
interface Article {
  id: string;
  name: string;
  result: Array<{
    paymentDate: string;
    paymentAmount: number;
  }>;
}

interface Category {
  categoryName: string;
  articles: Article[];
}

interface AccountData {
  accountId: string;
  accountName: string;
  netAmount: number;
  totalIncome: number;
  totalExpense: number;
  start: Array<{
    paymentDate: string;
    paymentAmount: number;
  }>;
  end: Array<{
    paymentDate: string;
    paymentAmount: number;
  }>;
}

const MONTHS_RU = [
  "январь",
  "февраль",
  "март",
  "апрель",
  "май",
  "июнь",
  "июль",
  "август",
  "сентябрь",
  "октябрь",
  "ноябрь",
  "декабрь",
];

const ACTIVITY_LABELS: ActivityLabels = {
  startPeriod: "Деньги на начало периода",
  operating: "Операционная деятельность",
  investment: "Инвестиционная деятельность",
  financial: "Финансовая деятельность",
  technicalOperations: "Техническая деятельность",
  personalIncomeExpenses: "Личные доходы/расходы",
  endPeriod: "Деньги на конец периода",
};

const createMonthsMap = (data: DDSData): Map<string, Set<number>> => {
  const monthsMap = new Map<string, Set<number>>();

  Object.values(data).forEach((activity) => {
    if (typeof activity === "object" && activity !== null) {
      if ("income" in activity && activity.income) {
        Object.keys(activity.income).forEach((month) => {
          if (!monthsMap.has(month)) {
            monthsMap.set(month, new Set());
          }
        });
      }
      if ("consumption" in activity && activity.consumption) {
        Object.keys(activity.consumption).forEach((month) => {
          if (!monthsMap.has(month)) {
            monthsMap.set(month, new Set());
          }
        });
      }
    }
  });

  return monthsMap;
};

const formatMonthDisplay = (dateStr: string): string => {
  if (!dateStr) return "";
  const [year, month] = dateStr.split("-");
  const monthIndex = parseInt(month) - 1;
  return `${MONTHS_RU[monthIndex]} ${year}`;
};

const sortMonths = (months: string[]): string[] => {
  return months.sort((a, b) => {
    const [yearA, monthA] = a.split("-");
    const [yearB, monthB] = b.split("-");
    const yearDiff = parseInt(yearA) - parseInt(yearB);
    if (yearDiff !== 0) return yearDiff;
    return parseInt(monthA) - parseInt(monthB);
  });
};

const createPaymentNode = (
  type: "income" | "expense",
  categories: Category[] | undefined,
  parentKey: string,
  months: string[],
  activity: ActivityData,
): TreeNode => {
  const label = type === "income" ? "Поступление" : "Расход";

  const categoryNodes = (categories || []).map((category) => {
    const articlesChildren = (category.articles || []).map((article) => {
      const nodeData = {
        expense: article.name,
        ...Object.fromEntries(
          months.map((month) => {
            const result = article.result?.find((r) => r.paymentDate === month);
            const amount = result?.paymentAmount;
            if (amount === undefined || amount === null) return [month, "-"];

            const value = type === "expense" && amount !== 0 ? -amount : amount;
            return [month, value];
          }),
        ),
      };
      return {
        key: `${parentKey}-${category.categoryName}-${article.id}`,
        data: nodeData,
        children: [],
      };
    });

    const categorySummary = Object.fromEntries(
      months.map((month) => {
        const sum = (category.articles || []).reduce((acc, article) => {
          const result = article.result?.find((r) => r.paymentDate === month);
          return acc + (result?.paymentAmount ?? 0);
        }, 0);

        const hasData = category.articles.some((a) =>
          a.result?.find((r) => r.paymentDate === month),
        );
        if (sum === 0 && !hasData) {
          return [month, "-"];
        }

        const value = type === "expense" && sum !== 0 ? -sum : sum;
        return [month, value];
      }),
    );

    const categoryNodeData = {
      expense: category.categoryName,
      ...categorySummary,
    };

    return {
      key: `${parentKey}-${category.categoryName}`,
      data: categoryNodeData,
      children: articlesChildren,
    };
  });

  const summaryData = {
    expense: label,
    ...Object.fromEntries(
      months.map((month) => {
        const consumptionValue = activity.consumption?.[month];
        const value =
          type === "income"
            ? activity.income?.[month]
            : consumptionValue
              ? -consumptionValue
              : consumptionValue;
        return [month, value ?? "-"];
      }),
    ),
  };

  return {
    key: `${parentKey}-${type}`,
    data: summaryData,
    children: categoryNodes.length > 0 ? categoryNodes : [],
  };
};

const createActivityNode = (
  activityKey: string,
  activity: ActivityData,
  index: number,
  months: string[],
): TreeNode => {
  const nodeData = {
    expense: ACTIVITY_LABELS[activityKey as keyof ActivityLabels],
    ...Object.fromEntries(
      months.map((month) => {
        const income = activity.income?.[month] || 0;
        const consumption = activity.consumption?.[month] || 0;
        const total = income - consumption;
        return [month, total];
      }),
    ),
  };

  return {
    key: `activity-${activityKey}`,
    data: nodeData,
    children: [
      createPaymentNode(
        "income",
        activity.typeOfPayment_1,
        `activity-${activityKey}-1`,
        months,
        activity,
      ),
      createPaymentNode(
        "expense",
        activity.typeOfPayment_2,
        `activity-${activityKey}-2`,
        months,
        activity,
      ),
    ],
  };
};

const createSaldoNode = (data: DDSData, months: string[]): TreeNode => {
  const nodeData = {
    expense: "Чистый денежный поток",
    ...Object.fromEntries(
      months.map((month) => {
        let monthSaldo = 0;

        Object.entries(data).forEach(([key, activity]) => {
          if (
            typeof activity === "object" &&
            activity !== null &&
            key !== "incomeAll" &&
            key !== "consumptionAll" &&
            key !== "SaldoFinancial" &&
            key !== "saldo"
          ) {
            const income = (activity as ActivityData).income?.[month] || 0;
            const consumption =
              (activity as ActivityData).consumption?.[month] || 0;
            monthSaldo += income - consumption;
          }
        });

        return [month, monthSaldo || "-"];
      }),
    ),
  };

  return {
    key: "saldo",
    data: nodeData,
    children: [],
  };
};

const createStartEndPeriodNode = (
  type: "startPeriod" | "endPeriod",
  accounts: AccountData[],
  index: number,
  months: string[],
): TreeNode => {
  const label =
    type === "startPeriod"
      ? "Деньги на начало периода"
      : "Деньги на конец периода";

  const children = accounts.map((account) => {
    const nodeData = {
      expense: account.accountName,
      ...Object.fromEntries(
        months.map((month) => {
          const result =
            type === "startPeriod"
              ? account.start?.find((r) => r.paymentDate === month)
              : account.end?.find((r) => r.paymentDate === month);
          return [month, result?.paymentAmount ?? "-"];
        }),
      ),
    };

    return {
      key: `${type}-${account.accountId}`,
      data: nodeData,
      children: [],
    };
  });

  return {
    key: `period-${type}`,
    data: {
      expense: label,
      ...Object.fromEntries(
        months.map((month) => {
          const sum = children.reduce((acc, child) => {
            const value = (child.data as Record<string, number | string>)[
              month
            ];
            return acc + (value === "-" ? 0 : Number(value));
          }, 0);
          return [month, sum || "-"];
        }),
      ),
    },
    children: children.length > 0 ? (children as TreeNode[]) : [],
  };
};

const createTreeNodes = (
  data: DDSData,
  months: string[],
  accounts: Array<AccountData | unknown>,
): TreeNode[] => {
  const startPeriodNode = createStartEndPeriodNode(
    "startPeriod",
    accounts as AccountData[],
    0,
    months,
  );

  const activityNodes = Object.keys(ACTIVITY_LABELS)
    .filter((key) => key !== "startPeriod" && key !== "endPeriod")
    .map((activityKey, index) => {
      const activity = data[activityKey as keyof DDSData];
      if (
        typeof activity === "object" &&
        activity !== null &&
        "typeOfPayment_1" in activity &&
        "typeOfPayment_2" in activity
      ) {
        return createActivityNode(
          activityKey,
          activity as ActivityData,
          index + 1,
          months,
        );
      }
      return null;
    })
    .filter((node): node is TreeNode => node !== null);

  const endPeriodNode = createStartEndPeriodNode(
    "endPeriod",
    accounts as AccountData[],
    activityNodes.length + 1,
    months,
  );
  const saldoNode = createSaldoNode(data, months);

  return [startPeriodNode, ...activityNodes, saldoNode, endPeriodNode];
};

export default function DDSTable({
  modeSelector,
}: {
  modeSelector?: ReactNode;
}) {
  const [ddsData, setDDSData] = useState<DDSData | null>(null);
  const [isLoading, setLoading] = useState<boolean>(true);
  const [additionalData, setAdditionalData] = useState<
    Partial<AdditionalDataTransaction>
  >({});
  const [dateRange, setDateRange] = useState<{
    dateFrom: Date | null;
    dateTo: Date | null;
  }>(() => {
    const today = new Date();
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    return {
      dateFrom: oneYearAgo,
      dateTo: today,
    };
  });
  const [filters, setFilters] = useState<DDSFilters>({
    accountId: null,
    month: null,
  });
  const [expandedKeys, setExpandedKeys] = useState<{ [key: string]: boolean }>(
    {},
  );
  const [accounts, setAccounts] = useState<AccountData[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        let resultData;
        const rawAccountsData = await fetchAccountsBalance();
        const accountsData = rawAccountsData.accounts as AccountData[];

        if (dateRange.dateFrom && dateRange.dateTo) {
          resultData = await fetchDDSDataWithDate(
            dateRange.dateFrom.toISOString(),
            dateRange.dateTo.toISOString(),
          );
        } else if (filters.accountId) {
          resultData = await fetchDDSDataByAccount(filters.accountId);
        } else if (filters.month) {
          const monthNumber = String(
            MONTHS_RU.findIndex(
              (m) => m.toLowerCase() === filters.month?.toLowerCase(),
            ) + 1,
          ).padStart(2, "0");
          const year = new Date().getFullYear();
          resultData = await fetchDDSDataByMonth(`${year}-${monthNumber}`);
        } else {
          const currentYear = new Date().getFullYear();
          resultData = await fetchDDSDataByYear(currentYear);
        }
        setDDSData(resultData);
        setAccounts(accountsData);

        const initialExpandedKeys = Object.keys(ACTIVITY_LABELS)
          .filter((key) => key !== "startPeriod" && key !== "endPeriod")
          .reduce(
            (acc, key) => {
              acc[`activity-${key}`] = true;
              return acc;
            },
            {} as { [key: string]: boolean },
          );
        setExpandedKeys(initialExpandedKeys);
      } catch (error) {
        console.error("Failed to fetch DDS data:", error);
        toast.error("Не удалось загрузить данные");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dateRange, filters]);

  useEffect(() => {
    const fetchAdditionalData = async () => {
      try {
        const accounts = await fetchAccountsData();
        setAdditionalData({ accounts });
      } catch (error) {
        console.error("Failed to fetch additional data:", error);
        toast.error("Не удалось загрузить дополнительные данные");
      }
    };

    fetchAdditionalData();
  }, []);

  const handleDateRangeChange = (
    dateFrom: Date | null,
    dateTo: Date | null,
  ) => {
    setDateRange({ dateFrom, dateTo });
    setFilters({
      accountId: null,
      month: null,
    });
  };

  const handleFiltersChange = (newFilters: DDSFilters) => {
    setDateRange({ dateFrom: null, dateTo: null });
    const changedFilter = Object.entries(newFilters).find(
      ([key, value]) => value !== filters[key as keyof DDSFilters],
    );

    if (changedFilter) {
      const [filterKey, filterValue] = changedFilter;

      if (filterValue !== null) {
        setFilters({
          accountId: filterKey === "accountId" ? (filterValue as string) : null,
          month: filterKey === "month" ? (filterValue as string) : null,
        });
      } else {
        setFilters((prev) => ({
          ...prev,
          [filterKey as keyof DDSFilters]: null,
        }));
      }
    }
  };

  const rowClassName = (node: TreeNode) => {
    const keyStr = String(node.key);
    const level = keyStr.split("-").length - 1;

    // Листовые узлы (финансовые статьи)
    if (!node.children || node.children.length === 0) {
      return { "leaf-row": true };
    }

    return {
      "parent-row-0": level === 0,
      "parent-row-1": level === 1,
      "parent-row-2": level > 1,
    };
  };
  const valueTemplate = (rowData: TreeNode, options: ColumnBodyOptions) => {
    if (!rowData.data) return null;
    const value = (rowData.data as TreeNodeData)[options.field];
    if (value === undefined || value === null) return null;

    // Прочерк для пустых значений
    if (value === "-")
      return <span className="text-[18px] text-slate-200">—</span>;

    const keyStr = String(rowData.key);
    const parts = keyStr.split("-");
    const level = parts.length - 1;
    const isLeaf = !rowData.children || rowData.children.length === 0;

    // Определяем главную строку (уровень 0 или 1 в зависимости от вашей структуры ключей)
    const isMain =
      level === 0 ||
      (level === 1 &&
        (parts[0] === "activity" ||
          parts[0] === "period" ||
          parts[0] === "saldo"));

    if (options.field === "expense") {
      const paddingClass =
        {
          0: "pl-0",
          1: "pl-4",
          2: "pl-8",
          3: "pl-10",
        }[Math.min(level, 3)] || "pl-12";

      // Шрифт и размер точно как в псевдокоде
      const fontSize = isMain ? "text-[16px]" : "text-[14px]";
      const fontWeight = isMain
        ? "font-bold text-slate-600"
        : "font-medium text-slate-500";

      return (
        <span
          className={`${paddingClass} ${fontSize} ${fontWeight} inline-flex items-center uppercase leading-none tracking-tight`}
        >
          {!isLeaf && (
            <span className="mr-2 text-[7px] leading-none text-slate-300"></span>
          )}
          {value}
        </span>
      );
    }

    // Обработка числовых значений
    const parsedValue =
      typeof value === "number" ? value : parseFloat(value.toString());
    if (isNaN(parsedValue)) return <span className="text-[10px]">{value}</span>;

    // Цвета и шрифт для сумм
    const color =
      parsedValue < 0
        ? "text-rose-500"
        : isMain
          ? "text-slate-600"
          : "text-slate-400";
    const formatted = formatCurrency(parsedValue).split("₽")[0].trim();

    return (
      <span
        className={`${color} whitespace-nowrap text-[16px] font-bold leading-none`}
      >
        {formatted}
        <span className="ml-1 text-[15px] font-normal opacity-60">₽</span>
      </span>
    );
  };

  // const valueTemplate = (rowData: TreeNode, options: ColumnBodyOptions) => {
  //     if (!rowData.data) return null;
  //     const value = (rowData.data as TreeNodeData)[options.field];
  //     if (value === undefined || value === null) return null;
  //     if (value === '-') return <span className="text-slate-200 text-sm">—</span>;

  //     const keyStr = String(rowData.key);
  //     const parts = keyStr.split('-');
  //     const level = parts.length - 1;
  //     const isLeaf = !rowData.children || rowData.children.length === 0;

  //     // Определяем, является ли это верхней категорией активности
  //     // level 1, не листовой, starts with period/activity/saldo
  //     const isMainActivity = level === 1 && !isLeaf && (parts[0] === 'period' || parts[0] === 'activity' || parts[0] === 'saldo');

  //     if (options.field === 'expense') {
  //       const paddingClass = {
  //         0: 'pl-0',
  //         1: 'pl-6',
  //         2: 'pl-12',
  //         3: 'pl-16'
  //       }[Math.min(level, 3)] || 'pl-20';

  //       // Стили в зависимости от типа узла:
  //       // Главные активности (ОПЕРАЦИОННАЯ, ИНВЕСТИЦИОННАЯ и т.д.): font-bold (700)
  //       // Листовые узлы: font-medium (500) - тоньше
  //       // Остальные родительские узлы (типы платежей, категории): font-semibold (600)
  //       let fontWeight = "font-medium text-slate-600";
  //       let fontSize = "text-base";

  //       if (isMainActivity) {
  //         fontWeight = "font-bold text-slate-800";
  //         fontSize = "text-sm";
  //       } else if (!isLeaf) {
  //         fontWeight = "font-semibold text-slate-700";
  //       }

  //       return <span className={`${paddingClass} ${fontWeight} ${fontSize}`}>{value}</span>;
  //     }

  //     // Обработка числовых значений
  //     const parsedValue = typeof value === 'number' ? value : parseFloat(value.toString());
  //     if (isNaN(parsedValue)) return <span>{value}</span>;

  //     // Стили для сумм - главные активности темнее, остальные светлее
  //     const color = parsedValue < 0 ? "text-rose-500" : (isMainActivity ? "text-slate-900" : "text-slate-400");
  //     const formatted = formatCurrency(parsedValue).split('₽')[0].trim();

  //     return <span className={`${color} text-sm font-bold justify-items-end`}>
  //       {formatted}
  //       <span className="ml-1 opacity-50 font-normal text-xs">₽</span>
  //     </span>;
  //   };

  // expander flag no longer needed, columns use boolean property
  // const expander = (data: TreeNode) => {
  //   return !!(data.children && data.children.length > 0);
  // };

  const getAllKeys = (nodesToScan: TreeNode[]): { [key: string]: boolean } => {
    let keys: { [key: string]: boolean } = {};
    nodesToScan.forEach((node) => {
      if (node.key) {
        keys[node.key] = true;
      }
      if (node.children && node.children.length > 0) {
        const childKeys = getAllKeys(node.children as TreeNode[]);
        keys = { ...keys, ...childKeys };
      }
    });
    return keys;
  };

  const toggleExpandAll = (nodesToToggle: TreeNode[]) => {
    const allKeys = getAllKeys(nodesToToggle);
    const isAnythingExpanded = Object.keys(expandedKeys).length > 0;
    setExpandedKeys(isAnythingExpanded ? {} : allKeys);
  };

  if (isLoading) return <Loader />;
  if (!ddsData) return null;

  const monthsMap = createMonthsMap(ddsData);
  const months = sortMonths(Array.from(monthsMap.keys()));
  const nodes = createTreeNodes(ddsData, months, accounts);
  const tableMinWidth = Math.max(960, 330 + months.length * 150);

  return (
    <Card className="overflow-hidden rounded-[32px] border border-slate-200/70 bg-white/90 shadow-[0_28px_80px_-36px_rgba(15,23,42,0.28)]">
      <div className="border-b border-slate-200/70 bg-white/80 px-3 py-2 md:px-4">
        <AccordionFilters>
          <div
            className={`grid gap-3 ${
              modeSelector
                ? "xl:grid-cols-2 2xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.95fr)_minmax(320px,0.82fr)]"
                : "xl:grid-cols-2 2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)]"
            } 2xl:items-stretch`}
          >
            <DateRangeYearFilter onDateRangeChange={handleDateRangeChange} />
            <Filters
              onFiltersChange={handleFiltersChange}
              additionalData={additionalData}
              currentFilters={filters}
            />
            {modeSelector ? modeSelector : null}
          </div>
        </AccordionFilters>
      </div>

      <Card className="rounded-none border-0 bg-white p-0 shadow-none">
        <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.1),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-6 py-5">
          <button
            onClick={() => toggleExpandAll(nodes)}
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 transition-colors hover:text-slate-600"
          >
            {Object.keys(expandedKeys).length === 0 ? (
              <>
                <span className="text-xs text-slate-300">▼</span>
                Развернуть всё
              </>
            ) : (
              <>
                <span className="text-xs text-slate-300">▲</span>
                Свернуть всё
              </>
            )}
          </button>
        </div>

        <div className="bg-gradient-to-b from-slate-50 to-white p-3 md:p-4">
          <div className="overflow-x-auto rounded-[28px] border border-slate-200/80 bg-white/90 p-2 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.3)]">
            <TreeTable
              value={nodes}
              rowClassName={rowClassName}
              expandedKeys={expandedKeys}
              onToggle={(e) => setExpandedKeys(e.value)}
              scrollable
              className="dds-compact-table" // Добавляем класс для CSS
              tableStyle={{ minWidth: `${tableMinWidth}px` }}
            >
              <Column
                field="expense"
                // Передаем не строку, а обертку со стилем
                header={
                  <span className="text-[13px] font-black uppercase tracking-widest">
                    СТАТЬИ
                  </span>
                }
                expander
                style={{ width: "250px" }}
                body={valueTemplate}
                headerClassName="py-5 px-6 border-b border-slate-50"
              />
              {months.map((col, i) => (
                <Column
                  key={i}
                  field={col}
                  // Здесь тоже делаем обертку
                  header={
                    <span className="text-[13px] font-black uppercase tracking-widest">
                      {formatMonthDisplay(col)}
                    </span>
                  }
                  style={{ width: "150px" }}
                  body={valueTemplate}
                  className="text-right"
                  headerClassName="px-6 text-right py-5 border-b border-slate-50"
                />
              ))}
            </TreeTable>
          </div>
        </div>
      </Card>
    </Card>
  );
}
