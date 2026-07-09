import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { buildCashFlowContext } from "@/lib/ai/context/buildCashFlowContext";
import { buildABCContext } from "@/lib/ai/context/buildABCContext";
import { buildProfitAndLossContext } from "@/lib/ai/context/buildProfitAndLossContext";
import { buildFinanceAssistantPrompt } from "@/lib/ai/prompts";
import {
  AiProviderConfigurationError,
  AiProviderUpstreamError,
  generateAssistantReply,
  getConfiguredAiProviderId,
  getConfiguredAiProviderLabel,
} from "@/lib/ai/provider";
import type {
  AiChatContextRequest,
  AiChatRequestBody,
  AssistantMessage,
} from "@/lib/ai/types";
import { COOKIE_NAMES } from "@/lib/cookieNames";

const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 4001;

class ValidationError extends Error {}

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isABCReportType(value: unknown) {
  return value === "Article" || value === "Barcode" || value === "ProductType";
}

function normalizePercentString(value: unknown) {
  if (typeof value !== "string") {
    return "0";
  }

  const trimmed = value.trim().replace(",", ".");
  const parsed = Number(trimmed);

  if (!trimmed || !Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    return "0";
  }

  return trimmed;
}

function normalizeMessages(value: unknown): AssistantMessage[] {
  if (!Array.isArray(value)) {
    throw new ValidationError("Сообщения не переданы.");
  }

  // Keep the prompt bounded before adding report context to the model request.
  const normalized = value
    .map((message) => {
      if (!message || typeof message !== "object") {
        return null;
      }

      const candidate = message as Record<string, unknown>;
      const role = candidate.role;
      const content = candidate.content;

      if (
        (role !== "user" && role !== "assistant") ||
        typeof content !== "string"
      ) {
        return null;
      }

      const trimmedContent = content.trim();

      if (!trimmedContent) {
        return null;
      }

      return {
        role,
        content: trimmedContent.slice(0, MAX_MESSAGE_LENGTH),
      } satisfies AssistantMessage;
    })
    .filter((message): message is AssistantMessage => message !== null)
    .slice(-MAX_MESSAGES);

  if (!normalized.length) {
    throw new ValidationError("История диалога пуста.");
  }

  if (normalized[normalized.length - 1]?.role !== "user") {
    throw new ValidationError(
      "Последнее сообщение должно быть от пользователя.",
    );
  }

  return normalized;
}

function normalizeContext(value: unknown): AiChatContextRequest {
  if (!value || typeof value !== "object") {
    throw new ValidationError("Контекст отчета не передан.");
  }

  const candidate = value as Record<string, unknown>;

  if (candidate.type === "cash-flow") {
    const dateFrom =
      typeof candidate.dateFrom === "string" ? candidate.dateFrom : "";
    const dateTo = typeof candidate.dateTo === "string" ? candidate.dateTo : "";
    const viewMode =
      candidate.viewMode === "quarterly" ? "quarterly" : "monthly";

    if (!isIsoDate(dateFrom) || !isIsoDate(dateTo)) {
      throw new ValidationError("Период передан в неверном формате.");
    }

    return {
      type: "cash-flow",
      dateFrom,
      dateTo,
      viewMode,
    };
  }

  if (candidate.type === "abc") {
    const dateFrom =
      typeof candidate.dateFrom === "string" ? candidate.dateFrom : "";
    const dateTo = typeof candidate.dateTo === "string" ? candidate.dateTo : "";

    if (!isIsoDate(dateFrom) || !isIsoDate(dateTo)) {
      throw new ValidationError("Период передан в неверном формате.");
    }

    return {
      type: "abc",
      dateFrom,
      dateTo,
      source: candidate.source === "ozon" ? "ozon" : "wildberries",
      reportType: isABCReportType(candidate.reportType)
        ? candidate.reportType
        : "Barcode",
      tax: normalizePercentString(candidate.tax),
      kpiManager: normalizePercentString(candidate.kpiManager),
      isUnit: candidate.isUnit === true,
    };
  }

  if (candidate.type !== "profit-and-loss") {
    throw new ValidationError("Неподдерживаемый тип отчета для AI.");
  }

  const dateFrom =
    typeof candidate.dateFrom === "string" ? candidate.dateFrom : "";
  const dateTo = typeof candidate.dateTo === "string" ? candidate.dateTo : "";
  const reportMethod =
    candidate.reportMethod === "accrual"
      ? "accrual"
      : candidate.reportMethod === "wildberries"
        ? "wildberries"
        : candidate.reportMethod === "ozon"
          ? "ozon"
          : "cash";

  if (!isIsoDate(dateFrom) || !isIsoDate(dateTo)) {
    throw new ValidationError("Период передан в неверном формате.");
  }

  return {
    type: "profit-and-loss",
    dateFrom,
    dateTo,
    reportMethod,
  };
}

function getProviderConfigurationHint() {
  return getConfiguredAiProviderId() === "yandex"
    ? "Проверьте YANDEX_API_KEY, YANDEX_FOLDER_ID и YANDEX_MODEL_URI на сервере."
    : "Проверьте OPENAI_API_KEY и OPENAI_MODEL на сервере.";
}

function getProviderAccessHint() {
  return getConfiguredAiProviderId() === "yandex"
    ? "Проверьте API-ключ Yandex, folder/project ID и URI модели Alice."
    : "Проверьте модель и ключ доступа OpenAI.";
}

export async function POST(request: Request) {
  const providerId = getConfiguredAiProviderId();
  const providerLabel = getConfiguredAiProviderLabel();

  try {
    const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Пользователь не авторизован." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as Partial<AiChatRequestBody> | null;
    const messages = normalizeMessages(body?.messages);
    const context = normalizeContext(body?.context);
    const preparedContext =
      context.type === "profit-and-loss"
        ? await buildProfitAndLossContext({
            token,
            context,
          })
        : context.type === "abc"
          ? await buildABCContext({
              token,
              context,
            })
          : await buildCashFlowContext({
              token,
              context,
            });

    const reply = await generateAssistantReply({
      instructions: buildFinanceAssistantPrompt(preparedContext),
      messages,
    });

    return NextResponse.json({
      reply,
      context: {
        type: preparedContext.type,
        title: preparedContext.title,
        periodLabel: preparedContext.periodLabel,
      },
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (error instanceof AiProviderConfigurationError) {
      return NextResponse.json(
        {
          error: `${providerLabel} еще не настроен. ${getProviderConfigurationHint()}`,
        },
        { status: 503 },
      );
    }

    if (error instanceof AiProviderUpstreamError) {
      console.error("AI upstream error:", error);

      const responseBody = error.responseBody ?? "";

      if (
        providerId === "openai" &&
        error.status === 429 &&
        responseBody.includes("insufficient_quota")
      ) {
        return NextResponse.json(
          {
            error:
              "OpenAI отклонил запрос: у проекта закончилась квота или не настроен billing. Проверьте лимиты и оплату в OpenAI.",
          },
          { status: 429 },
        );
      }

      if (providerId === "yandex" && error.status === 401) {
        return NextResponse.json(
          {
            error:
              "Alice/Yandex AI Studio отклонил авторизацию. Проверьте YANDEX_API_KEY.",
          },
          { status: 401 },
        );
      }

      if (providerId === "yandex" && error.status === 403) {
        return NextResponse.json(
          {
            error:
              "Alice/Yandex AI Studio отклонил запрос по правам доступа. Для выбранной папки нужны роли ai.assistants.editor, editor или admin.",
          },
          { status: 403 },
        );
      }

      if (providerId === "yandex" && error.status === 400) {
        return NextResponse.json(
          {
            error:
              "Alice/Yandex AI Studio отклонил запрос. Проверьте YANDEX_FOLDER_ID и YANDEX_MODEL_URI: для Alice обычно нужен folder/project ID и модель вида gpt://<folder>/alice-lite/latest.",
          },
          { status: 400 },
        );
      }

      return NextResponse.json(
        {
          error: `Не удалось получить ответ от ${providerLabel}. ${getProviderAccessHint()}`,
        },
        { status: 502 },
      );
    }

    console.error("AI chat route error:", error);

    return NextResponse.json(
      {
        error: "Внутренняя ошибка AI-модуля.",
      },
      { status: 500 },
    );
  }
}
