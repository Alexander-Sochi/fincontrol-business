"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  Bot,
  Boxes,
  CalendarRange,
  Check,
  Database,
  MessageSquareText,
  RefreshCcw,
  SendHorizontal,
  Settings2,
  WalletCards,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";

import ChatMessage from "@/components/AI/ChatMessage";
import DatePicker from "@/components/DatePicker/DatePicker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ABC_REPORT_TYPE_OPTIONS,
  getABCReportTypeLabel,
} from "@/lib/abcReportConfig";
import type {
  ABCReportType,
  ABCReportSource,
  AiChatContextRequest,
  AiChatResponse,
  AiReportType,
  AssistantMessage,
  CashFlowViewMode,
  ProfitAndLossReportMethod,
} from "@/lib/ai/types";
import { formatApiDate, parseApiDate } from "@/lib/date";

type ClientChatMessage = AssistantMessage & {
  id: string;
};

const STARTER_PROMPTS: Record<AiReportType, string[]> = {
  "profit-and-loss": [
    "Почему чистая прибыль изменилась относительно предыдущего месяца?",
    "Покажи 3 главных фактора давления на прибыль за период.",
    "Сформулируй короткий вывод для собственника по этому отчету.",
  ],
  "cash-flow": [
    "Почему по ДДС просел чистый денежный поток?",
    "Какие статьи сильнее всего давят на выбытия за период?",
    "Сформулируй короткий вывод по ликвидности и движению денег.",
  ],
  abc: [
    "Какие позиции сильнее всего формируют выручку в ABC-отчете?",
    "Где маржа проседает и какие товары стоит проверить первыми?",
    "Сформулируй короткий вывод по ассортименту для собственника.",
  ],
};

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDateInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getLastSixFullMonthsRange() {
  const now = new Date();
  const dateTo = new Date(now.getFullYear(), now.getMonth(), 0);
  const dateFrom = new Date(now.getFullYear(), now.getMonth() - 6, 1);

  return {
    dateFrom: formatDateInput(dateFrom),
    dateTo: formatDateInput(dateTo),
  };
}

function getLastFullMonthRange() {
  const now = new Date();
  const dateFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const dateTo = new Date(now.getFullYear(), now.getMonth(), 0);

  return {
    dateFrom: formatDateInput(dateFrom),
    dateTo: formatDateInput(dateTo),
  };
}

function getReportLabel(reportType: AiReportType) {
  if (reportType === "profit-and-loss") {
    return "ОПиУ";
  }

  if (reportType === "abc") {
    return "ABC";
  }

  return "ДДС";
}

function getMethodLabel(reportMethod: ProfitAndLossReportMethod) {
  if (reportMethod === "cash") {
    return "Кассовый метод";
  }

  if (reportMethod === "accrual") {
    return "Метод начисления";
  }

  if (reportMethod === "ozon") {
    return "Ozon";
  }

  return "Wildberries";
}

function getViewModeLabel(viewMode: CashFlowViewMode) {
  return viewMode === "monthly" ? "Месячный режим" : "Квартальный режим";
}

function getABCModeLabel(isUnit: boolean) {
  return isUnit ? "Поштучный режим" : "Сводный режим";
}

function getABCSourceLabel(source: ABCReportSource) {
  return source === "ozon" ? "Ozon" : "Wildberries";
}

function normalizePercentInput(value: string) {
  const trimmed = value.trim().replace(",", ".");

  if (!trimmed) {
    return "0";
  }

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    return "0";
  }

  return trimmed;
}

function getPeriodLabel(context: AiChatContextRequest) {
  const start = new Date(`${context.dateFrom}T00:00:00`);
  const end = new Date(`${context.dateTo}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${context.dateFrom} - ${context.dateTo}`;
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .formatRange(start, end)
    .replace(/[\u00a0\u202f]/g, " ");
}

function buildInitialContext(searchParams: ReturnType<typeof useSearchParams>) {
  const defaultRange = getLastSixFullMonthsRange();
  const queryContext = searchParams.get("context");
  const queryDateFrom = searchParams.get("dateFrom");
  const queryDateTo = searchParams.get("dateTo");
  const queryReportMethod = searchParams.get("reportMethod");
  const queryViewMode = searchParams.get("viewMode");
  const queryABCReportType = searchParams.get("reportType");
  const queryABCSource = searchParams.get("source");
  const queryTax = searchParams.get("tax");
  const queryKpiManager = searchParams.get("kpiManager");
  const queryIsUnit = searchParams.get("isUnit");

  if (queryContext === "cash-flow") {
    return {
      type: "cash-flow",
      dateFrom: queryDateFrom ?? defaultRange.dateFrom,
      dateTo: queryDateTo ?? defaultRange.dateTo,
      viewMode: queryViewMode === "quarterly" ? "quarterly" : "monthly",
    } satisfies AiChatContextRequest;
  }

  if (queryContext === "abc") {
    const abcDefaultRange =
      queryDateFrom && queryDateTo ? defaultRange : getLastFullMonthRange();

    return {
      type: "abc",
      dateFrom: queryDateFrom ?? abcDefaultRange.dateFrom,
      dateTo: queryDateTo ?? abcDefaultRange.dateTo,
      source: queryABCSource === "ozon" ? "ozon" : "wildberries",
      reportType:
        queryABCReportType === "Article" || queryABCReportType === "ProductType"
          ? queryABCReportType
          : "Barcode",
      tax: normalizePercentInput(queryTax ?? "0"),
      kpiManager: normalizePercentInput(queryKpiManager ?? "0"),
      isUnit: queryIsUnit === "true" || queryIsUnit === "1",
    } satisfies AiChatContextRequest;
  }

  return {
    type: "profit-and-loss",
    dateFrom: queryDateFrom ?? defaultRange.dateFrom,
    dateTo: queryDateTo ?? defaultRange.dateTo,
    reportMethod:
      queryReportMethod === "accrual"
        ? "accrual"
        : queryReportMethod === "wildberries"
          ? "wildberries"
          : queryReportMethod === "ozon"
            ? "ozon"
            : "cash",
  } satisfies AiChatContextRequest;
}

function createWelcomeMessage(
  context: AiChatContextRequest,
): ClientChatMessage {
  const reportLabel = getReportLabel(context.type);
  const secondaryLabel =
    context.type === "profit-and-loss"
      ? getMethodLabel(context.reportMethod)
      : context.type === "cash-flow"
        ? getViewModeLabel(context.viewMode)
        : `${getABCSourceLabel(context.source)}, ${getABCReportTypeLabel(
            context.reportType,
          )}, ${getABCModeLabel(context.isUnit)}`;

  return {
    id: createId(),
    role: "assistant",
    content: [
      `Я подключен к контексту ${reportLabel}.`,
      `Период: ${getPeriodLabel(context)}.`,
      secondaryLabel,
      context.type === "profit-and-loss"
        ? "Могу объяснить динамику прибыли, маржи, расходов и подготовить выводы для собственника."
        : context.type === "cash-flow"
          ? "Могу разобрать движение денег, давление на выбытия, отрицательные периоды и общую картину ликвидности."
          : "Могу разобрать выручку, маржу, ABC-рейтинг, слабые позиции и выводы по ассортименту.",
    ].join("\n"),
  };
}

function getContextAccentText(context: AiChatContextRequest) {
  if (context.type === "profit-and-loss") {
    return `${getMethodLabel(context.reportMethod)}. Можно разбирать прибыль, маржу, структуру расходов и выводы по результату периода.`;
  }

  if (context.type === "abc") {
    return `${getABCReportTypeLabel(context.reportType)}, ${getABCModeLabel(
      context.isUnit,
    )}, ${getABCSourceLabel(
      context.source,
    )}. Можно анализировать выручку, маржу, рейтинг ABC и слабые позиции ассортимента.`;
  }

  return `${getViewModeLabel(context.viewMode)}. Можно анализировать поступления, выбытия, чистый денежный поток и давление на ликвидность.`;
}

function getChatTitle(context: AiChatContextRequest) {
  if (context.type === "profit-and-loss") {
    return "Чат с анализом ОПиУ";
  }

  if (context.type === "abc") {
    return "Чат с анализом ABC";
  }

  return "Чат с анализом ДДС";
}

function getChatDescription(context: AiChatContextRequest) {
  if (context.type === "profit-and-loss") {
    return "Ассистент отвечает по выбранному контексту ОПиУ и опирается на данные отчета, а не на свободные догадки.";
  }

  if (context.type === "abc") {
    return "Ассистент отвечает по выбранному контексту ABC и опирается на данные ассортиментного анализа, а не на свободные догадки.";
  }

  return "Ассистент отвечает по выбранному контексту ДДС и опирается на данные движения денежных средств, а не на свободные догадки.";
}

function getQuestionPlaceholder(context: AiChatContextRequest) {
  if (context.type === "profit-and-loss") {
    return "Например: почему снизилась прибыль, что давит на маржу, какие статьи стоит проверить?";
  }

  if (context.type === "abc") {
    return "Например: какие товары дают выручку, где слабая маржа, какие позиции стоит проверить?";
  }

  return "Например: почему просел денежный поток, какие выбытия самые крупные, есть ли риск кассового разрыва?";
}

export default function AssistantChat() {
  const searchParams = useSearchParams();
  const initialContext = buildInitialContext(searchParams);
  const [context, setContext] = useState<AiChatContextRequest>(initialContext);
  const [messages, setMessages] = useState<ClientChatMessage[]>([
    createWelcomeMessage(initialContext),
  ]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyContext = (nextContext: AiChatContextRequest) => {
    setContext(nextContext);
    setMessages([createWelcomeMessage(nextContext)]);
    setDraft("");
    setError(null);
  };

  const handleReportChange = (reportType: AiReportType) => {
    if (reportType === context.type) {
      return;
    }

    if (reportType === "profit-and-loss") {
      applyContext({
        type: "profit-and-loss",
        dateFrom: context.dateFrom,
        dateTo: context.dateTo,
        reportMethod: "cash",
      });
      return;
    }

    if (reportType === "abc") {
      applyContext({
        type: "abc",
        dateFrom: context.dateFrom,
        dateTo: context.dateTo,
        source: "wildberries",
        reportType: "Barcode",
        tax: "0",
        kpiManager: "0",
        isUnit: false,
      });
      return;
    }

    applyContext({
      type: "cash-flow",
      dateFrom: context.dateFrom,
      dateTo: context.dateTo,
      viewMode: "monthly",
    });
  };

  const handleProfitAndLossMethodChange = (
    reportMethod: ProfitAndLossReportMethod,
  ) => {
    if (context.type !== "profit-and-loss") {
      return;
    }

    applyContext({
      ...context,
      reportMethod,
    });
  };

  const handleCashFlowViewModeChange = (viewMode: CashFlowViewMode) => {
    if (context.type !== "cash-flow") {
      return;
    }

    applyContext({
      ...context,
      viewMode,
    });
  };

  const handleABCReportTypeChange = (reportType: ABCReportType) => {
    if (context.type !== "abc") {
      return;
    }

    applyContext({
      ...context,
      reportType,
    });
  };

  const handleABCSourceChange = (source: ABCReportSource) => {
    if (context.type !== "abc") {
      return;
    }

    applyContext({
      ...context,
      source,
    });
  };

  const handleABCFilterChange = (
    field: "tax" | "kpiManager",
    value: string,
  ) => {
    if (context.type !== "abc") {
      return;
    }

    const nextValue = value.replace(",", ".");
    const parsed = Number(nextValue);

    if (nextValue && (!Number.isFinite(parsed) || parsed < 0 || parsed > 100)) {
      return;
    }

    applyContext({
      ...context,
      [field]: nextValue,
    });
  };

  const handleABCUnitModeChange = (isUnit: boolean) => {
    if (context.type !== "abc") {
      return;
    }

    applyContext({
      ...context,
      isUnit,
    });
  };

  const handleDateChange = (field: "dateFrom" | "dateTo", value: string) => {
    applyContext({
      ...context,
      [field]: value,
    } as AiChatContextRequest);
  };

  const handleNewDialog = () => {
    applyContext(context);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const question = draft.trim();

    if (!question || loading) {
      return;
    }

    const nextMessages: ClientChatMessage[] = [
      ...messages,
      {
        id: createId(),
        role: "user",
        content: question,
      },
    ];

    setMessages(nextMessages);
    setDraft("");
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          context,
          messages: nextMessages.map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      const payload = (await response.json()) as
        | AiChatResponse
        | {
            error?: string;
          };

      if (!response.ok || !("reply" in payload)) {
        const message =
          payload && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Не удалось получить ответ AI.";
        throw new Error(message);
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: createId(),
          role: "assistant",
          content: payload.reply,
        },
      ]);
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Не удалось получить ответ AI.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDraftKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }

    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  };

  const reportLabel = getReportLabel(context.type);
  const quickPrompts = STARTER_PROMPTS[context.type];
  const secondaryContextValue =
    context.type === "profit-and-loss"
      ? getMethodLabel(context.reportMethod)
      : context.type === "cash-flow"
        ? getViewModeLabel(context.viewMode)
        : `${getABCSourceLabel(context.source)}, ${getABCReportTypeLabel(
            context.reportType,
          )}, ${getABCModeLabel(context.isUnit)}`;

  return (
    <div className="grid items-start gap-3 sm:gap-4 min-[1024px]:h-[calc(100svh-2rem)] min-[1024px]:min-h-[620px] min-[1024px]:grid-cols-[280px_minmax(0,1fr)] min-[1024px]:items-stretch min-[1280px]:grid-cols-[296px_minmax(0,1fr)] min-[1450px]:gap-5 min-[1800px]:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="flex flex-col overflow-hidden rounded-[20px] border border-slate-200/80 bg-white/95 shadow-[0_28px_80px_-42px_rgba(15,23,42,0.38)] sm:rounded-[24px] min-[1024px]:sticky min-[1024px]:top-4 min-[1024px]:h-full min-[1450px]:rounded-[28px]">
        <div className="relative overflow-hidden border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.18),transparent_44%),linear-gradient(180deg,#f8fbff_0%,#ffffff_100%)] p-3.5 sm:p-4 min-[1450px]:p-5">
          <div className="pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-full bg-blue-200/20 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-[0_12px_28px_-12px_rgba(37,99,235,0.8)]">
                <Settings2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold tracking-tight text-slate-950">
                  Контекст анализа
                </h2>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <Check className="h-3.5 w-3.5" />
                  {reportLabel} подключён
                </div>
              </div>
            </div>

            <button
              type="button"
              aria-label="Новый диалог"
              title="Новый диалог"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-blue-200 hover:text-blue-700"
              onClick={handleNewDialog}
            >
              <RefreshCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-4 min-[1024px]:min-h-0 min-[1024px]:flex-1 min-[1024px]:overflow-y-auto min-[1450px]:p-5">
          <div className="grid gap-4 md:grid-cols-2 min-[1024px]:grid-cols-1">
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Источник данных
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
                <button
                  type="button"
                  onClick={() => handleReportChange("profit-and-loss")}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold transition ${
                    context.type === "profit-and-loss"
                      ? "bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-500 hover:bg-white/70 hover:text-slate-800"
                  }`}
                >
                  <BarChart3 className="h-4 w-4" />
                  ОПиУ
                </button>
                <button
                  type="button"
                  onClick={() => handleReportChange("cash-flow")}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold transition ${
                    context.type === "cash-flow"
                      ? "bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-500 hover:bg-white/70 hover:text-slate-800"
                  }`}
                >
                  <WalletCards className="h-4 w-4" />
                  ДДС
                </button>
                <button
                  type="button"
                  onClick={() => handleReportChange("abc")}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold transition ${
                    context.type === "abc"
                      ? "bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-500 hover:bg-white/70 hover:text-slate-800"
                  }`}
                >
                  <Boxes className="h-4 w-4" />
                  ABC
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                {context.type === "profit-and-loss"
                  ? "Метод отчёта"
                  : context.type === "cash-flow"
                    ? "Формат отчёта"
                    : "Срез ABC"}
              </label>
              {context.type === "profit-and-loss" ? (
                <Select
                  value={context.reportMethod}
                  onValueChange={(value) =>
                    handleProfitAndLossMethodChange(
                      value as ProfitAndLossReportMethod,
                    )
                  }
                >
                  <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Кассовый метод</SelectItem>
                    <SelectItem value="accrual">Метод начисления</SelectItem>
                    <SelectItem value="wildberries">Wildberries</SelectItem>
                    <SelectItem value="ozon">Ozon</SelectItem>
                  </SelectContent>
                </Select>
              ) : context.type === "cash-flow" ? (
                <Select
                  value={context.viewMode}
                  onValueChange={(value) =>
                    handleCashFlowViewModeChange(value as CashFlowViewMode)
                  }
                >
                  <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Месячный режим</SelectItem>
                    <SelectItem value="quarterly">Квартальный режим</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Select
                  value={context.reportType}
                  onValueChange={(value) =>
                    handleABCReportTypeChange(value as ABCReportType)
                  }
                >
                  <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ABC_REPORT_TYPE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              <CalendarRange className="h-3.5 w-3.5" />
              Период анализа
            </div>
            <div className="grid gap-2 sm:grid-cols-2 min-[1024px]:grid-cols-1">
              <label className="block space-y-1.5">
                <span className="text-[10px] font-medium text-slate-400">
                  С даты
                </span>
                <DatePicker
                  aria-label="Дата начала периода"
                  field={{
                    value: parseApiDate(context.dateFrom),
                    onChange: (date) =>
                      handleDateChange(
                        "dateFrom",
                        date ? formatApiDate(date) : "",
                      ),
                  }}
                  buttonClassName="h-11 w-full rounded-2xl text-xs sm:w-full"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[10px] font-medium text-slate-400">
                  По дату
                </span>
                <DatePicker
                  aria-label="Дата окончания периода"
                  field={{
                    value: parseApiDate(context.dateTo),
                    onChange: (date) =>
                      handleDateChange(
                        "dateTo",
                        date ? formatApiDate(date) : "",
                      ),
                  }}
                  buttonClassName="h-11 w-full rounded-2xl text-xs sm:w-full"
                />
              </label>
            </div>
          </div>

          {context.type === "abc" ? (
            <div className="rounded-[20px] border border-slate-200 bg-slate-50/80 p-3.5">
              <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Параметры ABC
              </div>
              <div className="mb-3 space-y-1.5">
                <label className="text-xs font-medium text-slate-500">
                  Источник ABC
                </label>
                <Select
                  value={context.source}
                  onValueChange={(value) =>
                    handleABCSourceChange(value as ABCReportSource)
                  }
                >
                  <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-white text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="wildberries">Wildberries</SelectItem>
                    <SelectItem value="ozon">Ozon</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 min-[1024px]:grid-cols-1">
                <label className="space-y-1.5 text-xs font-medium text-slate-500">
                  Налоговая ставка, %
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={context.tax}
                    className="h-10 rounded-xl border-slate-200 bg-white"
                    onChange={(event) =>
                      handleABCFilterChange("tax", event.target.value)
                    }
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-slate-500">
                  KPI менеджера, %
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={context.kpiManager}
                    className="h-10 rounded-xl border-slate-200 bg-white"
                    onChange={(event) =>
                      handleABCFilterChange("kpiManager", event.target.value)
                    }
                  />
                </label>
              </div>

              <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition hover:border-blue-200">
                <Checkbox
                  checked={context.isUnit}
                  onCheckedChange={(checked) =>
                    handleABCUnitModeChange(Boolean(checked))
                  }
                  className="h-4 w-4 rounded-md"
                />
                <span className="text-xs font-medium text-slate-700">
                  Поштучный режим
                </span>
              </label>
            </div>
          ) : null}

          <div className="relative overflow-hidden rounded-[20px] border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50/60 p-3.5">
            <Database className="absolute -bottom-3 -right-2 h-16 w-16 text-blue-100" />
            <div className="relative flex items-center gap-2 text-xs font-semibold text-blue-900">
              <CalendarRange className="h-4 w-4 shrink-0 text-blue-600" />
              <span className="min-w-0 break-words">
                {getPeriodLabel(context)}
              </span>
            </div>
            <p className="relative mt-2 text-xs leading-5 text-blue-800/80">
              {getContextAccentText(context)}
            </p>
          </div>
        </div>
      </aside>

      <section className="min-w-0 overflow-hidden rounded-[20px] border border-slate-200/80 bg-white/95 shadow-[0_30px_90px_-44px_rgba(15,23,42,0.42)] sm:rounded-[24px] min-[1024px]:flex min-[1024px]:h-full min-[1024px]:flex-col min-[1450px]:rounded-[28px]">
        <div className="relative overflow-hidden border-b border-slate-200/70 bg-[radial-gradient(circle_at_85%_-20%,rgba(59,130,246,0.18),transparent_38%),linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] px-3.5 py-3.5 sm:px-5 sm:py-4 min-[1450px]:px-6 min-[1450px]:py-5">
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[15px] bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-[0_16px_32px_-14px_rgba(37,99,235,0.85)] sm:h-12 sm:w-12 sm:rounded-[18px]">
                <Bot className="h-5 w-5 sm:h-6 sm:w-6" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-[3px] border-white bg-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight text-slate-950 sm:text-xl">
                    {getChatTitle(context)}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    В сети
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm">
                  {getChatDescription(context)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm">
                <Database className="h-3.5 w-3.5 text-blue-600" />
                {secondaryContextValue}
              </span>
            </div>
          </div>
        </div>

        <ScrollArea className="h-[58svh] max-h-[620px] min-h-[420px] bg-[radial-gradient(circle_at_50%_0%,rgba(219,234,254,0.6),transparent_38%),linear-gradient(180deg,#f8fafc_0%,#ffffff_100%)] sm:h-[56svh] sm:max-h-[680px] sm:min-h-[460px] min-[1024px]:h-auto min-[1024px]:max-h-none min-[1024px]:min-h-0 min-[1024px]:flex-1">
          <div className="mx-auto max-w-5xl space-y-5 p-3 sm:p-5 min-[1450px]:p-6">
            <div className="flex items-center gap-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              <span className="h-px flex-1 bg-slate-200/80" />
              Сегодня
              <span className="h-px flex-1 bg-slate-200/80" />
            </div>

            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                role={message.role}
                content={message.content}
              />
            ))}

            {loading ? (
              <ChatMessage role="assistant" content="" loading />
            ) : null}

            <div className="pt-3">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                  <Wand2 className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-slate-800">
                    Быстрый старт
                  </div>
                  <div className="text-xs text-slate-400">
                    Выберите готовый вопрос или напишите свой
                  </div>
                </div>
              </div>
              <div className="grid gap-2 md:grid-cols-3">
                {quickPrompts.map((prompt, index) => (
                  <button
                    key={prompt}
                    type="button"
                    className="group flex min-h-[76px] items-start gap-2.5 rounded-2xl border border-slate-200 bg-white/90 p-3 text-left text-xs leading-5 text-slate-600 shadow-[0_10px_30px_-28px_rgba(15,23,42,0.7)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/90 hover:text-blue-950 hover:shadow-[0_14px_30px_-20px_rgba(37,99,235,0.5)]"
                    onClick={() => setDraft(prompt)}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[10px] font-bold text-blue-600 ring-1 ring-blue-100 transition group-hover:bg-white">
                      {index + 1}
                    </span>
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="border-t border-slate-200/70 bg-gradient-to-b from-slate-50/70 to-white p-2.5 sm:p-4 min-[1450px]:p-5">
          {error ? (
            <div className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit}>
            <div className="rounded-[22px] border border-slate-200 bg-white p-2 shadow-[0_16px_44px_-28px_rgba(15,23,42,0.48)] transition focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-50 sm:rounded-[24px]">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleDraftKeyDown}
                aria-label="Вопрос AI-финансисту"
                placeholder={getQuestionPlaceholder(context)}
                className="min-h-[72px] w-full resize-none bg-transparent px-2.5 py-2 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 sm:min-h-[64px] sm:px-3"
              />

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pb-0.5 pl-1 pr-12 pt-2 sm:pl-2 sm:pr-14">
                <div className="flex min-w-0 items-center gap-2 text-[11px] text-slate-400">
                  <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    Ответ по данным выбранного отчёта
                  </span>
                  <span className="sm:hidden">Контекст отчёта подключён</span>
                </div>

                <Button
                  type="submit"
                  className="h-10 shrink-0 rounded-[14px] bg-gradient-to-r from-blue-600 to-indigo-600 px-3 text-white shadow-[0_12px_24px_-12px_rgba(37,99,235,0.8)] hover:from-blue-700 hover:to-indigo-700 sm:px-4"
                  disabled={loading || !draft.trim()}
                >
                  <SendHorizontal className="mr-2 h-4 w-4" />
                  <span className="hidden min-[360px]:inline">Спросить AI</span>
                  <span className="min-[360px]:hidden">Спросить</span>
                </Button>
              </div>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
