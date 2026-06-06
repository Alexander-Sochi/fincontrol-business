import type { AssistantMessage } from "@/lib/ai/types";

type AiProviderId = "openai" | "yandex";

type ResponsesApiContentItem = {
  type?: string;
  text?: string;
  refusal?: string;
};

type ResponsesApiOutputItem = {
  type?: string;
  role?: string;
  content?: ResponsesApiContentItem[];
};

type ResponsesApiPayload = {
  output?: ResponsesApiOutputItem[];
};

type ResolvedAiProviderConfig = {
  id: AiProviderId;
  label: string;
  baseUrl: string;
  model: string;
  headers: Record<string, string>;
};

const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_OPENAI_MODEL = "gpt-4.1-mini";
const DEFAULT_YANDEX_BASE_URL = "https://ai.api.cloud.yandex.net/v1";
const DEFAULT_YANDEX_MODEL_NAME = "alice-lite";

export class AiProviderConfigurationError extends Error {}

export class AiProviderUpstreamError extends Error {
  status?: number;
  responseBody?: string;

  constructor(message: string, options?: { status?: number; responseBody?: string }) {
    super(message);
    this.status = options?.status;
    this.responseBody = options?.responseBody;
  }
}

function normalizeBaseUrl(value: string | undefined, fallback: string) {
  return value?.replace(/\/$/, "") ?? fallback;
}

function getConfiguredAiProviderId(): AiProviderId {
  return process.env.AI_PROVIDER?.trim().toLowerCase() === "yandex"
    ? "yandex"
    : "openai";
}

export function getConfiguredAiProviderLabel() {
  return getConfiguredAiProviderId() === "yandex"
    ? "Alice/Yandex AI Studio"
    : "OpenAI";
}

export { getConfiguredAiProviderId };

function mapMessageContent(message: AssistantMessage) {
  // Responses API separates user input and assistant output by content type.
  if (message.role === "assistant") {
    return [
      {
        type: "output_text" as const,
        text: message.content,
      },
    ];
  }

  return [
    {
      type: "input_text" as const,
      text: message.content,
    },
  ];
}

function extractOutputText(payload: ResponsesApiPayload) {
  const parts: string[] = [];

  for (const item of payload.output ?? []) {
    if (item.type !== "message" || item.role !== "assistant") {
      continue;
    }

    for (const content of item.content ?? []) {
      if (content.type === "output_text" && typeof content.text === "string") {
        parts.push(content.text);
      }

      if (content.type === "refusal" && typeof content.refusal === "string") {
        parts.push(content.refusal);
      }
    }
  }

  return parts.join("\n").trim();
}

function resolveOpenAiConfig(): ResolvedAiProviderConfig {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new AiProviderConfigurationError(
      "OPENAI_API_KEY is not configured on the server.",
    );
  }

  return {
    id: "openai",
    label: "OpenAI",
    baseUrl: normalizeBaseUrl(process.env.OPENAI_BASE_URL, DEFAULT_OPENAI_BASE_URL),
    model: process.env.OPENAI_MODEL ?? DEFAULT_OPENAI_MODEL,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
  };
}

function buildDefaultYandexModelUri(projectId: string) {
  return `gpt://${projectId}/${DEFAULT_YANDEX_MODEL_NAME}/latest`;
}

function resolveYandexConfig(): ResolvedAiProviderConfig {
  const apiKey = process.env.YANDEX_API_KEY;
  const projectId =
    process.env.YANDEX_FOLDER_ID?.trim() ?? process.env.YANDEX_PROJECT_ID?.trim() ?? "";
  const authScheme = process.env.YANDEX_AUTH_SCHEME?.trim() || "Bearer";
  const model =
    process.env.YANDEX_MODEL_URI?.trim() ||
    process.env.YANDEX_MODEL?.trim() ||
    (projectId ? buildDefaultYandexModelUri(projectId) : "");

  if (!apiKey) {
    throw new AiProviderConfigurationError(
      "YANDEX_API_KEY is not configured on the server.",
    );
  }

  if (!projectId) {
    throw new AiProviderConfigurationError(
      "YANDEX_FOLDER_ID or YANDEX_PROJECT_ID is not configured on the server.",
    );
  }

  if (!model) {
    throw new AiProviderConfigurationError(
      "YANDEX_MODEL_URI is not configured on the server.",
    );
  }

  return {
    id: "yandex",
    label: "Alice/Yandex AI Studio",
    baseUrl: normalizeBaseUrl(process.env.YANDEX_BASE_URL, DEFAULT_YANDEX_BASE_URL),
    model,
    headers: {
      Authorization: `${authScheme} ${apiKey}`,
      "Content-Type": "application/json",
      // Yandex's OpenAI-compatible endpoint expects the folder/project id here.
      "OpenAI-Project": projectId,
    },
  };
}

function resolveProviderConfig() {
  return getConfiguredAiProviderId() === "yandex"
    ? resolveYandexConfig()
    : resolveOpenAiConfig();
}

export async function generateAssistantReply({
  instructions,
  messages,
}: {
  instructions: string;
  messages: AssistantMessage[];
}) {
  const provider = resolveProviderConfig();

  const response = await fetch(`${provider.baseUrl}/responses`, {
    method: "POST",
    cache: "no-store",
    headers: provider.headers,
    body: JSON.stringify({
      model: provider.model,
      store: false,
      instructions,
      input: messages.map((message) => ({
        role: message.role,
        content: mapMessageContent(message),
      })),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new AiProviderUpstreamError(
      `${provider.label} responded with status ${response.status}. ${errorText}`.trim(),
      {
        status: response.status,
        responseBody: errorText,
      },
    );
  }

  const payload = (await response.json()) as ResponsesApiPayload;
  const reply = extractOutputText(payload);

  if (!reply) {
    throw new AiProviderUpstreamError(
      `${provider.label} returned an empty text response.`,
    );
  }

  return reply;
}
