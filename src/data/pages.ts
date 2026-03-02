export enum PagesPaths {
  "register" = "register",
  "login" = "login",
  "reset-password" = "reset-password",
  "about-us" = "about-us",
  "user-agreement" = "user-agreement",
  "privacy-policy" = "privacy-policy",
  "legal-information" = "legal-information",
  "public-offer" = "public-offer",
  "articles-settings" = "articles",
  "personal-settings" = "profile",
  "users" = "users",
  "journal" = "journal",
  "cost" = "cost",
  "self-purchase" = "self-purchase",
  "WB-financial-reports" = "WB-financial-reports",
  "dds" = "cash-flow",
  "opiu" = "profit-and-loss",
  "abc" = "abc",
  "balance" = "balance",
  "order-report" = "order-report",
  "comparison" = "comparison",
  "data-input" = "data-input",
  "reports" = "reports",
  "api-keys" = "api-keys",
  "advanced-settings"= "advanced-settings",
  "data-monitoring" = "data-monitoring",
  
}

export const PAGES_CONTACT_CARD = [
  {
    name: "Пользовательское соглашение",
    path: PagesPaths["user-agreement"],
  },
  {
    name: "Политика конфиденциальности",
    path: PagesPaths["privacy-policy"],
  },
  {
    name: "Юридическая информация",
    path: PagesPaths["legal-information"],
  },
  {
    name: "Публичная оферта",
    path: PagesPaths["public-offer"],
  },
];

export const PAGES_SETTINGS = [
  {
    name: "Профиль",
    path: PagesPaths["personal-settings"],
  },
  {
    name: "Пользователи",
    path: PagesPaths["users"],
  },
  {
    name: "Справочники",
    path: PagesPaths["articles-settings"],
  },
  {
    name: "API ключи",
    path: PagesPaths["api-keys"],
  },
  {
    name: "Расширенные настройки",
    path: PagesPaths["advanced-settings"],
  },
];
export const PAGES_DATA_INPUT = [
  {
    name: "Журнал операций",
    path: PagesPaths["journal"],
  },
];

export const PAGES_REPORTS = [
  {
    name: "ДДС",
    path: PagesPaths["dds"],
  },
  {
    name: "ОПиУ",
    path: PagesPaths["opiu"],
  },
  {
    name: "АВС",
    path: PagesPaths["abc"],
  },
  {
    name: "Мониторинг данных",
    path: PagesPaths["data-monitoring"],
  },
];

export const PAGES_KNOWLEDGE = [
  {
    name: "Внесение данных",
    path: PagesPaths["data-input"],
  },
  {
    name: "Отчеты",
    path: PagesPaths["reports"],
  },
];

export const PAGES_HEADER = [
  {
    name: "Регистрация",
    path: PagesPaths["register"],
  },
  {
    name: "Вход",
    path: PagesPaths["login"],
  },
  {
    name: "О нас",
    path: PagesPaths["about-us"],
  },
];
export const PAGE_RESET = {
  name: "Сбросить пароль",
  path: PagesPaths["reset-password"],
};
