"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarRange,
  RefreshCcw,
  SendHorizontal,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";

import ChatMessage from "@/components/AI/ChatMessage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  AiChatContextRequest,
  AiChatResponse,
  AiReportType,
  AssistantMessage,
  CashFlowViewMode,
  ProfitAndLossReportMethod,
} from "@/lib/ai/types";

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

  return "Wildberries";
}

function getViewModeLabel(viewMode: CashFlowViewMode) {
  return viewMode === "monthly" ? "Месячный режим" : "Квартальный режим";
}

function getABCModeLabel(isUnit: boolean) {
  return isUnit ? "Поштучный режим" : "Сводный режим";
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
  }).formatRange(start, end);
}

function buildInitialContext(searchParams: ReturnType<typeof useSearchParams>) {
  const defaultRange = getLastSixFullMonthsRange();
  const queryContext = searchParams.get("context");
  const queryDateFrom = searchParams.get("dateFrom");
  const queryDateTo = searchParams.get("dateTo");
  const queryReportMethod = searchParams.get("reportMethod");
  const queryViewMode = searchParams.get("viewMode");
  const queryABCReportType = searchParams.get("reportType");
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
        : `${getABCReportTypeLabel(context.reportType)}, ${getABCModeLabel(
            context.isUnit,
          )}`;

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

function getContextDescription(context: AiChatContextRequest) {
  if (context.type === "profit-and-loss") {
    return "Сейчас ассистент анализирует ОПиУ. При смене периода, метода или отчета диалог сбрасывается, чтобы ответы не смешивали разные данные.";
  }

  if (context.type === "abc") {
    return "Сейчас ассистент анализирует ABC-отчет. При смене периода, среза или отчета диалог сбрасывается, чтобы ответы не смешивали разные данные.";
  }

  return "Сейчас ассистент анализирует ДДС. При смене периода, режима или отчета диалог сбрасывается, чтобы ответы не смешивали разные данные.";
}

function getContextAccentText(context: AiChatContextRequest) {
  if (context.type === "profit-and-loss") {
    return `${getMethodLabel(context.reportMethod)}. Можно разбирать прибыль, маржу, структуру расходов и выводы по результату периода.`;
  }

  if (context.type === "abc") {
    return `${getABCReportTypeLabel(context.reportType)}, ${getABCModeLabel(
      context.isUnit,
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
        : `${getABCReportTypeLabel(context.reportType)}, ${getABCModeLabel(
            context.isUnit,
          )}`;

  return (
    <div className="grid items-start gap-4 xl:gap-5 min-[1450px]:grid-cols-[320px_minmax(0,1fr)] min-[1800px]:grid-cols-[360px_minmax(0,1fr)]">
      <Card className="rounded-[24px] border border-slate-200/80 bg-white/90 shadow-[0_24px_70px_-38px_rgba(15,23,42,0.3)]">
        <CardHeader className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="rounded-full bg-blue-100 px-2.5 py-1 text-blue-700 hover:bg-blue-100">
              AI-анализ
            </Badge>
            <Badge
              variant="outline"
              className="rounded-full border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-700"
            >
              {reportLabel}-контекст
            </Badge>
          </div>

          <div className="space-y-2">
            <CardTitle className="text-xl text-slate-900">
              Что анализируем
            </CardTitle>
            <p className="text-sm leading-6 text-slate-500">
              {getContextDescription(context)}
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 p-5 pt-0">
          <div className="grid gap-4 md:grid-cols-2 min-[1450px]:grid-cols-1">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Отчет
              </div>
              <Select
                value={context.type}
                onValueChange={(value) =>
                  handleReportChange(value as AiReportType)
                }
              >
                <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="profit-and-loss">ОПиУ</SelectItem>
                  <SelectItem value="cash-flow">ДДС</SelectItem>
                  <SelectItem value="abc">ABC</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                {context.type === "profit-and-loss"
                  ? "Метод"
                  : context.type === "cash-flow"
                    ? "Формат"
                    : "Срез ABC"}
              </div>
              {context.type === "profit-and-loss" ? (
                <Select
                  value={context.reportMethod}
                  onValueChange={(value) =>
                    handleProfitAndLossMethodChange(
                      value as ProfitAndLossReportMethod,
                    )
                  }
                >
                  <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Кассовый метод</SelectItem>
                    <SelectItem value="accrual">Метод начисления</SelectItem>
                    <SelectItem value="wildberries">Wildberries</SelectItem>
                  </SelectContent>
                </Select>
              ) : context.type === "cash-flow" ? (
                <Select
                  value={context.viewMode}
                  onValueChange={(value) =>
                    handleCashFlowViewModeChange(value as CashFlowViewMode)
                  }
                >
                  <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white">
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
                  <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white">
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

          <div className="grid gap-4 sm:grid-cols-2 min-[1450px]:grid-cols-1">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Дата от
              </div>
              <Input
                type="date"
                value={context.dateFrom}
                className="h-11 rounded-2xl border-slate-200 bg-white"
                onChange={(event) =>
                  handleDateChange("dateFrom", event.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Дата до
              </div>
              <Input
                type="date"
                value={context.dateTo}
                className="h-11 rounded-2xl border-slate-200 bg-white"
                onChange={(event) =>
                  handleDateChange("dateTo", event.target.value)
                }
              />
            </div>
          </div>

          {context.type === "abc" ? (
            <div className="rounded-[22px] border border-slate-200 bg-slate-50/80 p-4">
              <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Параметры ABC
              </div>
              <div className="grid gap-3 sm:grid-cols-2 min-[1450px]:grid-cols-1">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500">
                    Налоговая ставка, %
                  </div>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={context.tax}
                    className="h-10 rounded-2xl border-slate-200 bg-white"
                    onChange={(event) =>
                      handleABCFilterChange("tax", event.target.value)
                    }
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500">
                    KPI менеджера, %
                  </div>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={context.kpiManager}
                    className="h-10 rounded-2xl border-slate-200 bg-white"
                    onChange={(event) =>
                      handleABCFilterChange("kpiManager", event.target.value)
                    }
                  />
                </div>
              </div>

              <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <Checkbox
                  checked={context.isUnit}
                  onCheckedChange={(checked) =>
                    handleABCUnitModeChange(Boolean(checked))
                  }
                  className="mt-0.5 h-4 w-4 rounded-md"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-900">
                    Поштучный режим
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">
                    Использовать детальный формат ABC-расчета, как в отчете.
                  </span>
                </span>
              </label>
            </div>
          ) : null}

          <div className="rounded-[22px] border border-blue-100 bg-blue-50/80 p-4 text-sm text-blue-900">
            <div className="flex items-center gap-2 font-semibold">
              <CalendarRange className="h-4 w-4 shrink-0" />
              <span className="min-w-0 break-words">
                {getPeriodLabel(context)}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-blue-800/90">
              {getContextAccentText(context)}
            </p>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Быстрые вопросы
            </div>
            <div className="grid gap-2 md:grid-cols-2 min-[1450px]:grid-cols-1">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm leading-6 text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-900"
                  onClick={() => setDraft(prompt)}
                >
                  <span className="flex items-start gap-2">
                    <Wand2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>{prompt}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-2xl border-slate-200"
            onClick={handleNewDialog}
          >
            <RefreshCcw className="mr-2 h-4 w-4" />
            Новый диалог
          </Button>
        </CardContent>
      </Card>

      <Card className="min-w-0 overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/90 shadow-[0_24px_70px_-38px_rgba(15,23,42,0.3)]">
        <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.12),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between min-[1450px]:items-end">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                AI-финансист
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                  {getChatTitle(context)}
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  {getChatDescription(context)}
                </p>
              </div>
            </div>

            <div className="max-w-full rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm">
              {secondaryContextValue}
            </div>
          </div>
        </div>

        <ScrollArea className="h-[50svh] min-h-[360px] bg-gradient-to-b from-slate-50 to-white sm:h-[56svh] sm:min-h-[420px] min-[1450px]:h-[640px] 2xl:h-[700px]">
          <div className="space-y-4 p-3 sm:p-4 lg:p-5">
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
          </div>
        </ScrollArea>

        <div className="border-t border-slate-200/70 bg-white p-4 md:p-5">
          {error ? (
            <div className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <form className="space-y-3" onSubmit={handleSubmit}>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleDraftKeyDown}
              placeholder={getQuestionPlaceholder(context)}
              className="min-h-[112px] w-full resize-none rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100 sm:min-h-[104px]"
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-2xl text-xs leading-5 text-slate-500">
                Ассистент отвечает по данным выбранного отчета и периода.
              </p>

              <Button
                type="submit"
                className="h-11 w-full rounded-2xl bg-slate-900 px-5 text-white hover:bg-slate-800 sm:w-auto"
                disabled={loading || !draft.trim()}
              >
                <SendHorizontal className="mr-2 h-4 w-4" />
                Отправить
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
