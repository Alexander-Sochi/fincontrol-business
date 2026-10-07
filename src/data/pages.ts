export enum PagesPaths {
  "register" = "register",
  "login" = "login",
  "reset-password" = "reset-password",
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
  "bank-reconciliation" = "bank-reconciliation",
  "opiu" = "profit-and-loss",
  "abc" = "abc",
  "xyz" = "xyz",
  "order-report" = "order-report",
  "comparison" = "comparison",
  "data-input" = "data-input",
  "reports" = "reports",
  "onec" = "onec",
  "api-keys" = "api-keys",
  "report-settings" = "report-settings",
  "data-monitoring" = "data-monitoring",
  "desktop" = "desktop",
  "bank-integration" = "integrations/tbank",
  "one-c-integration" = "integrations/1c",
  "automation-rules" = "automation-rules",
  "platform-details" = "platform-details",
  "payment-calendar" = "payment-calendar",
}
export const Planning = [
  {
    name: "Платежный календарь",
    path: PagesPaths["payment-calendar"],
  },
];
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
    name: "Интеграции",
    path: PagesPaths["bank-integration"],
  },
  {
    name: "1С",
    path: PagesPaths["one-c-integration"],
  },
  {
    name: "Ключи маркетплейсов",
    path: PagesPaths["api-keys"],
  },
  {
    name: "Настройка отчётов",
    path: PagesPaths["report-settings"],
  },
  {
    name: "Правила автоматизации",
    path: PagesPaths["automation-rules"],
  },
  {
    name: "О системе",
    path: PagesPaths["platform-details"],
  },
];
export const PAGES_DATA_INPUT = [
  {
    name: "Журнал операций",
    path: PagesPaths["journal"],
  },
];

PAGES_DATA_INPUT.push({
  name: "Себестоимость",
  path: PagesPaths["cost"],
});

PAGES_DATA_INPUT.push({
  name: "Самовыкупы",
  path: PagesPaths["self-purchase"],
});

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
    name: "XYZ-анализ",
    path: PagesPaths["xyz"],
  },
  {
    name: "Мониторинг данных",
    path: PagesPaths["data-monitoring"],
  },
];

export const PAGES_KNOWLEDGE = [
  {
    name: "Сверка с банком",
    path: PagesPaths["bank-reconciliation"],
  },
  {
    name: "Операции",
    path: PagesPaths["data-input"],
  },
  {
    name: "Отчеты",
    path: PagesPaths["reports"],
  },
  {
    name: "1С",
    path: PagesPaths["onec"],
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
];
export const PAGE_RESET = {
  name: "Сбросить пароль",
  path: PagesPaths["reset-password"],
};
export const PAGE_DESKTOP = {
  name: "Рабочий стол",
  path: PagesPaths["desktop"],
};
