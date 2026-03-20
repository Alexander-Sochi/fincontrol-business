export enum ButtonsValues {
  initialAccountBalances = "initialAccountBalances",
  cashFlowCategories = "cashFlowCategories",
  directionsList = "directionsList",
  profitLossCategories = "profitLossCategories",
  contractorList = "contractorList",
  autoSettings = "autoSettings",
  handbooks = "handbooks",
}

export interface ArticlesButton {
  id: number;
  value: ButtonsValues;
  buttonName: string;
}

export const BUTTONS: ArticlesButton[] = [
  {
    id: 1,
    value: ButtonsValues.handbooks,
    buttonName: "Справочники",
  },
  {
    id: 2,
    value: ButtonsValues.initialAccountBalances,
    buttonName: "Информация по счетам",
  },
  {
    id: 3,
    value: ButtonsValues.cashFlowCategories,
    buttonName: "Список категорий ДДС",
  },
  {
    id: 4,
    value: ButtonsValues.directionsList,
    buttonName: "Список направлений",
  },
  {
    id: 5,
    value: ButtonsValues.contractorList,
    buttonName: "Список контрагентов",
  },
  {
    id: 6,
    value: ButtonsValues.autoSettings,
    buttonName: "Налоговая ставка",
  },
];
