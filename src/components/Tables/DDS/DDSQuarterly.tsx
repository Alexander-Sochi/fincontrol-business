"use client";

import { useState, useEffect } from "react";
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
  fetchAccountsBalance
} from "@/lib/dds";
import DateRangeYearFilter from "@/components/DateRangeYear/DateRangeYearFilter";
import { toast } from "sonner";
import { AdditionalDataTransaction, DDSData, DDSFilters, ActivityLabels, ActivityData, Category } from "@/types/types";
import "./DDS.css";
import Loader from "@/components/LoaderForTables/Loader";
import AccordionFilters from "@/components/AccordionFilters/AccordionFilters";

type TreeNodeData = {
  expense: string;
  [key: string]: string | number;
};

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
  "январь", "февраль", "март", "апрель", "май", "июнь",
  "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"
];

const ACTIVITY_LABELS: ActivityLabels = {
  startPeriod: "Деньги на начало периода",
  operating: "Операционная деятельность",
  investment: "Инвестиционная деятельность",
  financial: "Финансовая деятельность",
  technicalOperations: "Техническая деятельность",
  personalIncomeExpenses: "Личные доходы/расходы",
  endPeriod: "Деньги на конец периода"
};

const createMonthsMap = (data: DDSData): Map<string, Set<number>> => {
  const monthsMap = new Map<string, Set<number>>();

  Object.values(data).forEach(activity => {
    if (typeof activity === 'object' && activity !== null) {
      if ('income' in activity && activity.income) {
        Object.keys(activity.income).forEach(month => {
          if (!monthsMap.has(month)) {
            monthsMap.set(month, new Set());
          }
        });
      }
      if ('consumption' in activity && activity.consumption) {
        Object.keys(activity.consumption).forEach(month => {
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
  if (!dateStr) return '';
  const [year, month] = dateStr.split('-');
  const monthIndex = parseInt(month) - 1;
  return `${MONTHS_RU[monthIndex]} ${year}`;
};

const sortMonths = (months: string[]): string[] => {
  return months.sort((a, b) => {
    const [yearA, monthA] = a.split('-');
    const [yearB, monthB] = b.split('-');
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
  activity: ActivityData
): TreeNode => {
  const label = type === "income" ? "Поступление " : "Расход";

  const categoryNodes = (categories || []).map(category => {
    const articlesChildren = (category.articles || []).map(article => {
      const nodeData = {
        expense: article.name,
        ...Object.fromEntries(months.map(month => {
          const result = article.result?.find(r => r.paymentDate === month);
          return [month, result?.paymentAmount ?? '-'];
        }))
      };
      return {
        key: `${parentKey}-${category.categoryName}-${article.id}`,
        data: nodeData,
        children: []
      };
    });

    const categorySummary = Object.fromEntries(months.map(month => {
      const sum = (category.articles || []).reduce((acc, article) => {
        const result = article.result?.find(r => r.paymentDate === month);
        return acc + (result?.paymentAmount ?? 0);
      }, 0);
      return [month, sum || '-'];
    }));

    const categoryNodeData = {
      expense: category.categoryName,
      ...categorySummary
    };

    return {
      key: `${parentKey}-${category.categoryName}`,
      data: categoryNodeData,
      children: articlesChildren,
    };
  });

  const summaryData = {
    expense: label,
    ...Object.fromEntries(months.map(month => {
      const value = type === "income"
        ? activity.income?.[month]
        : activity.consumption?.[month];
      return [month, value ?? '-'];
    }))
  };

  return {
    key: `${parentKey}-${type}`,
    data: summaryData,
    children: categoryNodes.length > 0 ? categoryNodes : []
  };
};

const createActivityNode = (
  activityKey: string,
  activity: ActivityData,
  index: number,
  months: string[]
): TreeNode => {
  const nodeData = {
    expense: ACTIVITY_LABELS[activityKey as keyof ActivityLabels],
    ...Object.fromEntries(months.map(month => {
      const income = activity.income?.[month] || 0;
      const consumption = activity.consumption?.[month] || 0;
      const total = income + consumption;
      return [month, total];
    }))
  };

  return {
    key: `activity-${activityKey}`,
    data: nodeData,
    children: [
      createPaymentNode("income", activity.typeOfPayment_1, `activity-${activityKey}-1`, months, activity),
      createPaymentNode("expense", activity.typeOfPayment_2, `activity-${activityKey}-2`, months, activity)
    ]
  };
};

const createSaldoNode = (data: DDSData, months: string[]): TreeNode => {
  const nodeData = {
    expense: "Сальдо",
    ...Object.fromEntries(months.map(month => {
      let monthSaldo = 0;

      Object.entries(data).forEach(([key, activity]) => {
        if (typeof activity === 'object' && activity !== null &&
          key !== 'incomeAll' && key !== 'consumptionAll' && key !== 'SaldoFinancial' && key !== 'saldo') {
          const income = (activity as ActivityData).income?.[month] || 0;
          const consumption = (activity as ActivityData).consumption?.[month] || 0;
          monthSaldo += income + consumption;
        }
      });

      return [month, monthSaldo || '-'];
    }))
  };

  return {
    key: 'saldo',
    data: nodeData,
    children: []
  };
};

const createStartEndPeriodNode = (
  type: "startPeriod" | "endPeriod",
  accounts: AccountData[],
  index: number,
  months: string[]
): TreeNode => {
  const label = type === "startPeriod" ? "Деньги на начало периода" : "Деньги на конец периода";

  const children = accounts.map(account => {
    const nodeData = {
      expense: account.accountName,
      ...Object.fromEntries(months.map(month => {
        const result = type === "startPeriod"
          ? account.start?.find(r => r.paymentDate === month)
          : account.end?.find(r => r.paymentDate === month);
        return [month, result?.paymentAmount ?? '-'];
      }))
    };

    return {
      key: `${type}-${account.accountId}`,
      data: nodeData,
      children: []
    };
  });

  return {
    key: `period-${type}`,
    data: {
      expense: label,
      ...Object.fromEntries(months.map(month => {
        const sum = children.reduce((acc, child) => {
          const value = (child.data as Record<string, number | string>)[month];
          return acc + (value === '-' ? 0 : Number(value));
        }, 0);
        return [month, sum || '-'];
      }))
    },
    children: children.length > 0 ? children : []
  };
};

const createTreeNodes = (data: DDSData, months: string[], accounts: Array<AccountData | unknown>): TreeNode[] => {
  const startPeriodNode = createStartEndPeriodNode("startPeriod", accounts as AccountData[], 0, months);

  const activityNodes = Object.keys(ACTIVITY_LABELS)
    .filter(key => key !== "startPeriod" && key !== "endPeriod")
    .map((activityKey, index) => {
      const activity = data[activityKey as keyof DDSData];
      if (typeof activity === 'object' && activity !== null &&
        'typeOfPayment_1' in activity &&
        'typeOfPayment_2' in activity) {
        return createActivityNode(activityKey, activity as ActivityData, index + 1, months);
      }
      return null;
    })
    .filter((node): node is TreeNode => node !== null);

  const endPeriodNode = createStartEndPeriodNode("endPeriod", accounts as AccountData[], activityNodes.length + 1, months);
  const saldoNode = createSaldoNode(data, months);

  return [startPeriodNode, ...activityNodes, endPeriodNode, saldoNode];
};

export default function DDSTable() {
  const [ddsData, setDDSData] = useState<DDSData | null>(null);
  const [isLoading, setLoading] = useState<boolean>(true);
  const [additionalData, setAdditionalData] = useState<Partial<AdditionalDataTransaction>>({});
  const [dateRange, setDateRange] = useState<{ dateFrom: Date | null; dateTo: Date | null }>(() => {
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
  const [expandedKeys, setExpandedKeys] = useState<{ [key: string]: boolean }>({});
  const [accounts, setAccounts] = useState<AccountData[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        let resultData;
        const rawAccountsData = await fetchAccountsBalance();
        const accountsData = rawAccountsData.accounts;

        if (dateRange.dateFrom && dateRange.dateTo) {
          resultData = await fetchDDSDataWithDate(
            dateRange.dateFrom.toISOString(),
            dateRange.dateTo.toISOString()
          );
        } else if (filters.accountId) {
          resultData = await fetchDDSDataByAccount(filters.accountId);
        } else if (filters.month) {
          const monthNumber = String(MONTHS_RU.findIndex(m => m === filters.month) + 1).padStart(2, '0');
          const year = new Date().getFullYear();
          resultData = await fetchDDSDataByMonth(`${year}-${monthNumber}`);
        } else {
          const currentYear = new Date().getFullYear();
          resultData = await fetchDDSDataByYear(currentYear);
        }
        setDDSData(resultData);
        setAccounts(accountsData);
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

  const handleDateRangeChange = (dateFrom: Date | null, dateTo: Date | null) => {
    setDateRange({ dateFrom, dateTo });
    setFilters({
      accountId: null,
      month: null,
    });
  };

  const handleFiltersChange = (newFilters: DDSFilters) => {
    setDateRange({ dateFrom: null, dateTo: null });
    const changedFilter = Object.entries(newFilters).find(([key, value]) =>
      value !== filters[key as keyof DDSFilters]
    );

    if (changedFilter) {
      const [filterKey, filterValue] = changedFilter;

      if (filterValue !== null) {
        setFilters({
          accountId: filterKey === 'accountId' ? filterValue as string : null,
          month: filterKey === 'month' ? filterValue as string : null
        });
      } else {
        setFilters(prev => ({
          ...prev,
          [filterKey as keyof DDSFilters]: null
        }));
      }
    }
  };

  const rowClassName = (node: TreeNode) => {
    const keyStr = String(node.key);
    const level = keyStr.split('-').length - 1;

    // Листовые узлы (финансовые статьи)
    if (!node.children || node.children.length === 0) {
      return { "leaf-row": true };
    }

    // Родительские узлы (категории / активности)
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
    if (value === '-') return <span className="text-slate-200 text-[10px]">—</span>;

    const keyStr = String(rowData.key);
    const parts = keyStr.split('-');
    const level = parts.length - 1;
    const isLeaf = !rowData.children || rowData.children.length === 0;
    
    // Определяем, является ли это верхней категорией активности
    // level 1, не листовой, starts with period/activity/saldo
    const isMainActivity = level === 1 && !isLeaf && (parts[0] === 'period' || parts[0] === 'activity' || parts[0] === 'saldo');

    if (options.field === 'expense') {
      const paddingClass = {
        0: 'pl-0',
        1: 'pl-6',
        2: 'pl-10',
        3: 'pl-12'
      }[Math.min(level, 3)] || 'pl-14';

      // Стили в зависимости от типа узла: 
      // Главные активности (ОПЕРАЦИОННАЯ, ИНВЕСТИЦИОННАЯ и т.д.): font-bold (700)
      // Листовые узлы: font-medium (500) - тоньше
      // Остальные родительские узлы (типы платежей, категории): font-semibold (600)
      let fontWeight = "font-medium text-slate-500";
      let fontSize = "text-[10px]";
      
      if (isMainActivity) {
        fontWeight = "font-bold text-slate-900";
        fontSize = "text-[11px]";
      } else if (!isLeaf) {
        fontWeight = "font-semibold text-slate-600";
      }

      return (
        <span className={`${paddingClass} ${fontSize} ${fontWeight} uppercase tracking-tight leading-none`}>
          {value}
        </span>
      );
    }

    // Обработка числовых значений
    const parsedValue = typeof value === 'number' ? value : parseFloat(value.toString());
    if (isNaN(parsedValue)) return <span className="text-[10px]">{value}</span>;

    // Стили для сумм - главные активности темнее, остальные светлее
    const color = parsedValue < 0 ? "text-rose-500" : (isMainActivity ? "text-slate-900" : "text-slate-400");
    const formatted = formatCurrency(parsedValue).split('₽')[0].trim();
    
    return (
      <span className={`${color} text-[10px] font-bold whitespace-nowrap leading-none`}>
        {formatted}
        <span className="ml-1 opacity-60 font-normal text-[9px]">₽</span>
      </span>
    );
  };


  if (!ddsData) return null;

  const monthsMap = createMonthsMap(ddsData);
  const months = sortMonths(Array.from(monthsMap.keys()));
  const nodes = createTreeNodes(ddsData, months, accounts);

  return (
    <>
      <AccordionFilters>
        <DateRangeYearFilter onDateRangeChange={handleDateRangeChange} />
        <div className="mt-3">
          <Filters
            onFiltersChange={handleFiltersChange}
            additionalData={additionalData}
            currentFilters={filters}
          />
        </div>
      </AccordionFilters>

      <Card className="mt-4 p-0 shadow-none bg-white rounded-lg border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100">
          <button
            onClick={() => {
              const allKeys = nodes.reduce((acc: { [key: string]: boolean }, node) => {
                if (node.key) {
                  acc[node.key] = true;
                }
                if (node.children && node.children.length > 0) {
                  node.children.forEach(child => {
                    if (child.key) {
                      acc[child.key] = true;
                    }
                    if (child.children && child.children.length > 0) {
                      child.children.forEach(grandchild => {
                        if (grandchild.key) {
                          acc[grandchild.key] = true;
                        }
                      })
                    }
                  });
                }
                return acc;
              }, {});

              const isExpanded = Object.keys(expandedKeys).length > 0;
              setExpandedKeys(isExpanded ? {} : allKeys);
            }}
            className="flex items-center gap-2 text-slate-400 hover:text-slate-600 transition-colors text-xs font-bold uppercase tracking-widest"
          >
            {Object.keys(expandedKeys).length === 0 ? (
              <>
                <span className="text-slate-300 text-xs">▼</span>
                Развернуть всё
              </>
            ) : (
              <>
                <span className="text-slate-300 text-xs">▲</span>
                Свернуть всё
              </>
            )}
          </button>
        </div>
        {isLoading ? <Loader /> : (
          <div className="overflow-x-auto">
<TreeTable
  value={nodes}
  rowClassName={rowClassName}
  expandedKeys={expandedKeys}
  onToggle={(e) => setExpandedKeys(e.value)}
  scrollable
  tableStyle={{ minWidth: '100%' }}
  className="dds-treetable-compact" // Добавим класс для тонких линий
>
  <Column
    field="expense"
    header="СТАТЬИ"
    expander
    style={{ width: '300px' }}
    body={valueTemplate}
    headerClassName="text-[9px] font-black text-slate-300 uppercase tracking-widest bg-slate-50/5 py-4"
  />
  {months.map((col, i) => (
    <Column
      key={i}
      field={col}
      header={formatMonthDisplay(col).toUpperCase()}
      style={{ width: '120px' }} // Можно чуть сузить колонки
      body={valueTemplate}
      headerClassName="text-[9px] font-black text-slate-300 uppercase tracking-widest bg-slate-50/5 py-4 text-right"
    />
  ))}
</TreeTable>
          </div>
        )}
      </Card>
    </>
  );
}