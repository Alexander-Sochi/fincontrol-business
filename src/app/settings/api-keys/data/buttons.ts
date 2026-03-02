export enum ButtonsValues {
  wildberries = "wildberries",
  ozon = "ozon",
  all = "all",
}

export interface ArticlesButton {
  id: number;
  value: ButtonsValues;
  buttonName: string;
}

export const BUTTONS: ArticlesButton[] = [
  // {
  //   id: 1,
  //   value: ButtonsValues.all,
  //   buttonName: "API ключи"
  // },
  // {
  //   id: 2,
  //   value: ButtonsValues.wildberries,
  //   buttonName: "Wildberries",
  // },
  // {
  //   id: 3,
  //   value: ButtonsValues.ozon,
  //   buttonName: "Ozon",
  // }
];
