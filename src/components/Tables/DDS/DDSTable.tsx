"use client";

import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { TreeTable } from "primereact/treetable";
import { Column, ColumnBodyOptions } from "primereact/column";
import { TreeNode } from "primereact/treenode";
import { BarChart3, CalendarRange, Layers } from "lucide-react";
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
import DDSReportEmptyState from "./DDSReportEmptyState";
import DDSReportErrorState from "./DDSReportErrorState";
import { getDefaultDDSYearRange, hasDDSReportData } from "./ddsReportHelpers";
import ReportTableScrollArea from "@/components/Reports/ReportTableScrollArea";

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

const ARTICLE_COLUMN_WIDTH = 260;
const VALUE_COLUMN_WIDTH = 156;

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
  const monthIndex = parseInt(month, 10) - 1;
  return `${MONTHS_RU[monthIndex]} ${year}`;
};

const sortMonths = (months: string[]): string[] => {
  return months.sort((a, b) => {
    const [yearA, monthA] = a.split("-");
    const [yearB, monthB] = b.split("-");
    const yearDiff = parseInt(yearA, 10) - parseInt(yearB, 10);
    if (yearDiff !== 0) return yearDiff;
    return parseInt(monthA, 10) - parseInt(monthB, 10);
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

        const hasData = category.articles.some((article) =>
          article.result?.find((result) => result.paymentDate === month),
        );

        if (sum === 0 && !hasData) {
          return [month, "-"];
        }

        const value = type === "expense" && sum !== 0 ? -sum : sum;
        return [month, value];
      }),
    );

    return {
      key: `${parentKey}-${category.categoryName}`,
      data: {
        expense: category.categoryName,
        ...categorySummary,
      },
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
  months: string[],
): TreeNode => {
  const nodeData = {
    expense: ACTIVITY_LABELS[activityKey as keyof ActivityLabels],
    ...Object.fromEntries(
      months.map((month) => {
        const income = activity.income?.[month] || 0;
        const consumption = activity.consumption?.[month] || 0;
        return [month, income - consumption];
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
    children: children.length > 0 ? children : [],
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
    months,
  );

  const activityNodes = Object.keys(ACTIVITY_LABELS)
    .filter((key) => key !== "startPeriod" && key !== "endPeriod")
    .map((activityKey) => {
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
          months,
        );
      }
      return null;
    })
    .filter((node): node is TreeNode => node !== null);

  const endPeriodNode = createStartEndPeriodNode(
    "endPeriod",
    accounts as AccountData[],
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
  const defaultDateRange = useMemo(() => getDefaultDDSYearRange(), []);
  const [ddsData, setDDSData] = useState<DDSData | null>(null);
  const [isLoading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);
  const [additionalData, setAdditionalData] = useState<
    Partial<AdditionalDataTransaction>
  >({});
  const [dateRange, setDateRange] = useState<{
    dateFrom: Date | null;
    dateTo: Date | null;
  }>(defaultDateRange);
  const [filters, setFilters] = useState<DDSFilters>({
    accountId: null,
    month: null,
  });
  const [expandedKeys, setExpandedKeys] = useState<{ [key: string]: boolean }>(
    {},
  );
  const [accounts, setAccounts] = useState<AccountData[]>([]);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      try {
        setLoading(true);
        setLoadError(false);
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
              (month) => month.toLowerCase() === filters.month?.toLowerCase(),
            ) + 1,
          ).padStart(2, "0");
          const year = new Date().getFullYear();
          resultData = await fetchDDSDataByMonth(`${year}-${monthNumber}`);
        } else {
          const currentYear = new Date().getFullYear();
          resultData = await fetchDDSDataByYear(currentYear);
        }

        if (cancelled) return;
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
        if (cancelled) return;
        setDDSData(null);
        setAccounts([]);
        setLoadError(true);
        console.error("Failed to fetch DDS data:", error);
        toast.error("Не удалось загрузить данные");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchData();
    return () => {
      cancelled = true;
    };
  }, [dateRange, filters, retryVersion]);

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
    if (value === "-") {
      return <span className="text-[14px] text-slate-200">-</span>;
    }

    const keyStr = String(rowData.key);
    const parts = keyStr.split("-");
    const level = parts.length - 1;
    const isLeaf = !rowData.children || rowData.children.length === 0;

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
          1: "pl-3",
          2: "pl-6",
          3: "pl-8",
        }[Math.min(level, 3)] || "pl-10";

      const fontSize = isMain ? "text-[13px]" : "text-[12px]";
      const fontWeight = isMain
        ? "font-semibold text-slate-700"
        : !isLeaf
          ? "font-medium text-slate-600"
          : "font-medium text-slate-500";

      return (
        <span
          className={`${paddingClass} ${fontSize} ${fontWeight} inline-flex items-center uppercase leading-tight tracking-tight`}
        >
          {value}
        </span>
      );
    }

    const parsedValue =
      typeof value === "number" ? value : parseFloat(value.toString());

    if (Number.isNaN(parsedValue)) {
      return <span className="text-[10px]">{value}</span>;
    }

    const color =
      parsedValue < 0
        ? "text-rose-500"
        : isMain
          ? "text-slate-600"
          : "text-slate-400";
    const formatted = formatCurrency(parsedValue)
      .replace(/[^\d\s,.-]/g, "")
      .trim();

    return (
      <span
        className={`${color} whitespace-nowrap text-[13px] font-semibold leading-none`}
      >
        {formatted}
        <span className="ml-1 text-[11px] font-normal opacity-60">₽</span>
      </span>
    );
  };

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

  const monthsMap = ddsData
    ? createMonthsMap(ddsData)
    : new Map<string, Set<number>>();
  const months = sortMonths(Array.from(monthsMap.keys()));
  const nodes = ddsData ? createTreeNodes(ddsData, months, accounts) : [];
  const hasReportData = hasDDSReportData(ddsData);
  const tableWidth = ARTICLE_COLUMN_WIDTH + months.length * VALUE_COLUMN_WIDTH;
  const treeTableStyle: CSSProperties = {
    ["--dds-table-width" as string]: `${tableWidth}px`,
  };

  return (
    <Card className="overflow-hidden rounded-[24px] border border-slate-200/70 bg-white/90 shadow-[0_24px_70px_-38px_rgba(15,23,42,0.28)]">
      <div className="border-b border-slate-200/70 bg-white/80 px-2.5 py-2 md:px-3">
        <AccordionFilters>
          <div
            className={`grid gap-2.5 ${
              modeSelector
                ? "xl:grid-cols-2 2xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.95fr)_minmax(320px,0.82fr)]"
                : "xl:grid-cols-2 2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)]"
            } 2xl:items-stretch`}
          >
            <DateRangeYearFilter
              onDateRangeChange={handleDateRangeChange}
              initialRange={defaultDateRange}
            />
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
        <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.1),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-4 py-3.5">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                <BarChart3 className="h-3.5 w-3.5" />
                Месячный ДДС
              </div>
              <div>
                <h3 className="text-[17px] font-semibold text-slate-900 md:text-lg">
                  Месячная детализация движения денег
                </h3>
                <p className="mt-1 max-w-3xl text-[12px] leading-5 text-slate-500">
                  Следите за динамикой поступлений и списаний по месяцам,
                  анализируйте статьи и счета в одном табличном представлении.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm">
                <CalendarRange className="h-3 w-3" />
                Периодов: {months.length}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm">
                <Layers className="h-3 w-3" />
                Помесячный срез
              </span>
              {hasReportData ? (
                <button
                  onClick={() => toggleExpandAll(nodes)}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
                >
                  <span className="text-[10px] text-slate-400">
                    {Object.keys(expandedKeys).length === 0 ? "v" : "^"}
                  </span>
                  {Object.keys(expandedKeys).length === 0
                    ? "Развернуть всё"
                    : "Свернуть всё"}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="bg-gradient-to-b from-slate-50 to-white p-2.5 md:p-3">
            <div className="rounded-[20px] border border-slate-200/80 bg-white/90 p-1.5 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.3)]">
              <Loader
                variant="report"
                label="Загружаем отчет ДДС"
                badge="Сборка ДДС"
                title="ДДС собирается дольше обычного"
                description="Сверяем поступления, списания, счета и периоды. Таблица движения денег обновится автоматически, как только расчет будет завершен."
                pipeline="Движение денежных средств"
                steps={["Операции", "Счета", "Периоды"]}
              />
            </div>
          </div>
        ) : loadError ? (
          <DDSReportErrorState
            onRetry={() => setRetryVersion((value) => value + 1)}
          />
        ) : !hasReportData ? (
          <div className="bg-gradient-to-b from-slate-50 to-white p-2.5 md:p-3">
            <DDSReportEmptyState />
          </div>
        ) : (
          <div className="bg-gradient-to-b from-slate-50 to-white p-2.5 md:p-3">
            <ReportTableScrollArea
              minWidth={tableWidth}
              hint="Листайте ДДС по месяцам"
              className="border border-slate-200/80 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.3)]"
              viewportClassName="p-1.5"
            >
              <TreeTable
                value={nodes}
                rowClassName={rowClassName}
                expandedKeys={expandedKeys}
                onToggle={(e) => setExpandedKeys(e.value)}
                style={treeTableStyle}
                className="dds-compact-table dds-report-table"
                tableStyle={{
                  width: `${tableWidth}px`,
                  minWidth: `${tableWidth}px`,
                  tableLayout: "fixed",
                }}
              >
                <Column
                  field="expense"
                  header={
                    <span className="text-[11px] font-black uppercase tracking-[0.18em]">
                      СТАТЬИ
                    </span>
                  }
                  expander
                  headerStyle={{
                    width: `${ARTICLE_COLUMN_WIDTH}px`,
                    minWidth: `${ARTICLE_COLUMN_WIDTH}px`,
                    maxWidth: `${ARTICLE_COLUMN_WIDTH}px`,
                  }}
                  bodyStyle={{
                    width: `${ARTICLE_COLUMN_WIDTH}px`,
                    minWidth: `${ARTICLE_COLUMN_WIDTH}px`,
                    maxWidth: `${ARTICLE_COLUMN_WIDTH}px`,
                  }}
                  body={valueTemplate}
                  headerClassName="border-b border-slate-50 px-4 py-3"
                />
                {months.map((col) => (
                  <Column
                    key={col}
                    field={col}
                    header={
                      <span className="text-[11px] font-black uppercase tracking-[0.18em]">
                        {formatMonthDisplay(col)}
                      </span>
                    }
                    headerStyle={{
                      width: `${VALUE_COLUMN_WIDTH}px`,
                      minWidth: `${VALUE_COLUMN_WIDTH}px`,
                      maxWidth: `${VALUE_COLUMN_WIDTH}px`,
                    }}
                    bodyStyle={{
                      width: `${VALUE_COLUMN_WIDTH}px`,
                      minWidth: `${VALUE_COLUMN_WIDTH}px`,
                      maxWidth: `${VALUE_COLUMN_WIDTH}px`,
                    }}
                    body={valueTemplate}
                    className="text-right"
                    headerClassName="border-b border-slate-50 px-4 py-3 text-right"
                  />
                ))}
              </TreeTable>
            </ReportTableScrollArea>
          </div>
        )}
      </Card>
    </Card>
  );
}
