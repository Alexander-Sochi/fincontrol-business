export type DesktopDashboardTone =
  | "slate"
  | "blue"
  | "emerald"
  | "amber"
  | "rose";

export type DesktopDashboardIconKey =
  | "wallet"
  | "trending-up"
  | "shield"
  | "bar-chart"
  | "activity"
  | "landmark";

export interface DesktopDashboardStatus {
  label: string;
  tone: DesktopDashboardTone;
}

export interface DesktopDashboardProgress {
  percent: number;
  tone: DesktopDashboardTone;
}

export interface DesktopDashboardBreakdownRow {
  label: string;
  value: string;
  tone?: DesktopDashboardTone;
}

export interface DesktopDashboardRatioSegment {
  label: string;
  percent: number;
  tone: DesktopDashboardTone;
}

interface DesktopDashboardWidgetBase {
  id: string;
  title: string;
  value: string;
  valueTone?: DesktopDashboardTone;
  hint?: string;
  status?: DesktopDashboardStatus;
}

export interface DesktopDashboardMetricWidget
  extends DesktopDashboardWidgetBase {
  type: "metric";
}

export interface DesktopDashboardProgressWidget
  extends DesktopDashboardWidgetBase {
  type: "progress";
  progress: DesktopDashboardProgress;
}

export interface DesktopDashboardBreakdownWidget
  extends DesktopDashboardWidgetBase {
  type: "breakdown";
  rows: DesktopDashboardBreakdownRow[];
}

export interface DesktopDashboardRatioWidget
  extends DesktopDashboardWidgetBase {
  type: "ratio";
  segments: DesktopDashboardRatioSegment[];
}

export type DesktopDashboardWidget =
  | DesktopDashboardMetricWidget
  | DesktopDashboardProgressWidget
  | DesktopDashboardBreakdownWidget
  | DesktopDashboardRatioWidget;

export interface DesktopDashboardSection {
  id: string;
  title: string;
  description: string;
  icon: DesktopDashboardIconKey;
  tone: DesktopDashboardTone;
  widgets: DesktopDashboardWidget[];
}

export interface DesktopDashboardResponse {
  eyebrow: string;
  title: string;
  subtitle: string;
  periodLabel: string;
  updatedLabel: string;
  sections: DesktopDashboardSection[];
}

export const desktopDashboardMock: DesktopDashboardResponse = {
  eyebrow: "Рабочий стол",
  title: "Финансовый пульс",
  subtitle:
    "Ключевые показатели компании по деньгам, прибыли и устойчивости в одном обзорном экране.",
  periodLabel: "Июнь 2025",
  updatedLabel: "обновлено сегодня",
  sections: [
    {
      id: "cash-now",
      title: "Деньги сейчас — ДДС",
      description:
        "Быстрый обзор текущего денежного контура, ближайших поступлений и выплат.",
      icon: "wallet",
      tone: "emerald",
      widgets: [
        {
          id: "accounts-balance",
          type: "metric",
          title: "Остаток на счетах",
          value: "₽ 1 842 000",
          status: {
            label: "норма",
            tone: "emerald",
          },
        },
        {
          id: "cash-in-7-days",
          type: "progress",
          title: "Поступило за 7 дней",
          value: "₽ 430 000",
          hint: "план ₽ 500 000 · 86%",
          progress: {
            percent: 86,
            tone: "emerald",
          },
        },
        {
          id: "cash-out-7-days",
          type: "metric",
          title: "Выплаты ближ. 7 дней",
          value: "₽ 290 000",
          status: {
            label: "покрыто остатком",
            tone: "emerald",
          },
        },
        {
          id: "cash-gap",
          type: "metric",
          title: "Кассовый разрыв",
          value: "Нет",
          valueTone: "emerald",
          hint: "запас 53 дня",
        },
      ],
    },
    {
      id: "profitability",
      title: "Зарабатываю ли я — ОПиУ",
      description:
        "Показатели выручки, маржинальности и прибыли за текущий управленческий период.",
      icon: "trending-up",
      tone: "blue",
      widgets: [
        {
          id: "monthly-revenue",
          type: "metric",
          title: "Выручка (месяц)",
          value: "₽ 2 100 000",
          hint: "прошлый ₽ 1 930 000",
          status: {
            label: "+8.8%",
            tone: "emerald",
          },
        },
        {
          id: "gross-margin",
          type: "metric",
          title: "Валовая маржа",
          value: "38%",
          hint: "план 35%",
          status: {
            label: "выше плана",
            tone: "emerald",
          },
        },
        {
          id: "net-profit",
          type: "progress",
          title: "Чистая прибыль",
          value: "₽ 310 000",
          hint: "план ₽ 350 000 · 89%",
          progress: {
            percent: 89,
            tone: "amber",
          },
        },
        {
          id: "operating-expenses",
          type: "metric",
          title: "Операционные расходы",
          value: "₽ 1 490 000",
          hint: "план ₽ 1 400 000",
          status: {
            label: "+6.4%",
            tone: "rose",
          },
        },
      ],
    },
    {
      id: "stability",
      title: "Устойчивость — Баланс",
      description:
        "Показатели долговой нагрузки, структуры капитала и общей устойчивости бизнеса.",
      icon: "shield",
      tone: "amber",
      widgets: [
        {
          id: "receivables",
          type: "breakdown",
          title: "Дебиторка (мне должны)",
          value: "₽ 670 000",
          rows: [
            {
              label: "До 30 дней",
              value: "₽ 510 000",
            },
            {
              label: "Просрочена >30 дн",
              value: "₽ 160 000",
              tone: "rose",
            },
          ],
        },
        {
          id: "payables",
          type: "breakdown",
          title: "Кредиторка (я должен)",
          value: "₽ 380 000",
          rows: [
            {
              label: "До 30 дней",
              value: "₽ 380 000",
            },
            {
              label: "Просрочена",
              value: "нет",
              tone: "emerald",
            },
          ],
        },
        {
          id: "capital-structure",
          type: "ratio",
          title: "Структура капитала",
          value: "62% / 38%",
          hint: "собств. / заемный",
          segments: [
            {
              label: "собственный",
              percent: 62,
              tone: "emerald",
            },
            {
              label: "заемный",
              percent: 38,
              tone: "amber",
            },
          ],
        },
      ],
    },
  ],
};
