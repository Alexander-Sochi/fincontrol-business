import { TreeNode } from "primereact/treenode";

export const initData: TreeNode[] = [
  {
    id: "income",
    key: "income",
    data: { expense: "Выручка" },
    children: [],
  },

  {
    id: "directExpenses",
    key: "directExpenses",
    data: { expense: "Прямые расходы" },
    children: [],
  },

  {
    id: "grossProfit",
    key: "grossProfit",
    data: { expense: "Валовая прибыль" },
  },
  {
    id: "grossProfitMargin",
    key: "grossProfitMargin",
    data: { expense: "Рентабельность по валовой прибыли" },
  },

  {
    id: "indirectExpenses",
    key: "indirectExpenses",
    data: { expense: "Косвенные расходы" },
    children: [],
  },

  {
    id: "operatingProfit",
    key: "operatingProfit",
    data: { expense: "Операционная прибыль" },
  },
  {
    id: "operatingProfitMargin",
    key: "operatingProfitMargin",
    data: { expense: "Операционная рентабельность" },
  },

  {
    id: "otherIncome",
    key: "otherIncome",
    data: { expense: "Прочие доходы" },
    children: [],
  },

  {
    id: "otherExpense",
    key: "otherExpense",
    data: { expense: "Прочие расходы" },
    children: [],
  },

  {
    id: "netProfit",
    key: "netProfit",
    data: { expense: "Чистая прибыль" },
  },
  {
    id: "netProfitMargin",
    key: "netProfitMargin",
    data: { expense: "Рентабельность по чистой прибыли" },
  },

  {
    id: "profitWithdrawal",
    key: "profitWithdrawal",
    data: { expense: "Вывод прибыли" },
    children: [],
  },

  {
    id: "retainedEarnings",
    key: "retainedEarnings",
    data: { expense: "Нераспределенная прибыль" },
  },
];

export const months = {
  "01": "Январь",
  "02": "Февраль",
  "03": "Март",
  "04": "Апрель",
  "05": "Май",
  "06": "Июнь",
  "07": "Июль",
  "08": "Август",
  "09": "Сентябрь",
  "10": "Октябрь",
  "11": "Ноябрь",
  "12": "Декабрь",
} as const;
