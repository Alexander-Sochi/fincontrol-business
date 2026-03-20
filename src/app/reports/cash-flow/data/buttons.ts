export enum ButtonsValues {
  monthlyCashFlow = "monthlyCashFlow",
  quarterlyCashFlow = "quarterlyCashFlow",
}

export interface ArticlesButton {
  id: number;
  value: ButtonsValues;
  buttonName: string;
}

export const BUTTONS: ArticlesButton[] = [
  {
    id: 1,
    value: ButtonsValues.monthlyCashFlow,
    buttonName: "ДДС:Месячный отчет"
  },
  {
    id: 2,
    value: ButtonsValues.quarterlyCashFlow,
    buttonName: "Квартальный отчет",
  }
];
