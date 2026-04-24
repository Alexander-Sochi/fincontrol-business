export type WhatsNewTone = "blue" | "emerald" | "amber" | "slate";

export type WhatsNewIconKey = "book" | "wand" | "layout" | "user" | "chart";

export interface WhatsNewSpotlight {
  label: string;
  value: string;
  description: string;
  icon: WhatsNewIconKey;
  tone: WhatsNewTone;
}

export interface WhatsNewEntry {
  id: string;
  date: string;
  displayDate: string;
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  href: string;
  hrefLabel: string;
  icon: WhatsNewIconKey;
  tone: WhatsNewTone;
}

export const whatsNewSpotlights: WhatsNewSpotlight[] = [
  {
    label: "Новые условия правил автоматизации",
    value: "Журнал операций",
    description:
      "Теперь правила можно настраивать по назначению платежа, контрагенту и сумме.",
    icon: "wand",
    tone: "emerald",
  },
  {
    label: "Фильтры и поиск стали точнее",
    value: "Журнал операций",
    description:
      "Исправлен фильтр по DDS, добавлен поиск по всем колонкам и обновлен сам экран журнала операций.",
    icon: "book",
    tone: "blue",
  },
  {
    label: "Единый стиль платформы",
    value: "Отчеты и настройки",
    description:
      "Рабочий стол, отчёты и настройки теперь выглядят как единая система.",
    icon: "layout",
    tone: "amber",
  },
];

export const whatsNewEntries: WhatsNewEntry[] = [
  {
    id: "automation-rules-upgrade",
    date: "2026-03-26",
    displayDate: "26 марта 2026",
    badge: "Правила автоматизации",
    title:
      "Правила автоматизации журнала операций стали заметно гибче и полезнее в ежедневной работе",
    description:
      "Теперь автоматизация умеет работать не только по назначению платежа, но и по контрагенту и сумме операции. Это позволяет точнее разносить операции по статьям DDS и быстрее настраивать повторяющиеся сценарии.",
    bullets: [
      "Добавлены новые условия для правил автоматизации: назначение платежа, контрагент и сумма операции.",
      "Контрагента можно выбрать из списка по имени.",
      "Для суммы доступны операторы сравнения, предпросмотр совпадающих операций и корректное отображение правила в списке.",
    ],
    href: "/settings/automation-rules",
    hrefLabel: "Открыть правила автоматизации",
    icon: "wand",
    tone: "emerald",
  },
  {
    id: "journal-upgrade",
    date: "2026-03-26",
    displayDate: "26 марта 2026",
    badge: "Журнал операций",
    title:
      "Журнал операций стал современнее и удобнее для ежедневной ручной работы",
    description:
      "Экран журнала операций получил более цельный интерфейс, заметную hover-подсветку строк и более полезные фильтры. Теперь с журналом легче работать и быстрее находить нужные операции.",
    bullets: [
      "Исправлена работа фильтра по статье DDS, чтобы журнал показывал только подходящие операции.",
      "Добавлен поиск по всем основным колонкам журнала, включая значения вроде «Данные отсутствуют».",
      "Обновлен визуальный стиль журнала: единый блок, чище фильтры, лучше читаемость строк и действий.",
    ],
    href: "/data-input/journal",
    hrefLabel: "Открыть журнал операций",
    icon: "book",
    tone: "blue",
  },
  {
    id: "reports-and-platform-ui",
    date: "2026-03-26",
    displayDate: "26 марта 2026",
    badge: "Отчеты и интерфейс",
    title:
      "Ключевые отчеты, настройки и рабочий стол приведены к единому fintech-стилю платформы",
    description:
      "Мы собрали единый стиль для отчётов, рабочего стола и настроек. Интерфейс стал чище и понятнее.",
    bullets: [
      "Обновлены экраны ДДС, ОПиУ, ABC и рабочий стол.",
      "Разделы автоматизации, интеграции с банками, профиль, пользователи и статьи переведены на тот же стиль платформы.",
      "Добавлены база знаний и быстрые переходы в инструкции из ключевых модулей продукта.",
    ],
    href: "/desktop",
    hrefLabel: "Открыть рабочий стол",
    icon: "layout",
    tone: "amber",
  },
];
