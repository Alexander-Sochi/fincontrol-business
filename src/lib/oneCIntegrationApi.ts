"use client";

export type OneCAuthType = "none" | "apiKey" | "bearer" | "basic";

export type OneCIntegrationConfigPayload = {
  baseUrl: string;
  statementsPath: string;
  authType: OneCAuthType;
  apiKeyHeaderName?: string;
  apiKey?: string;
  bearerToken?: string;
  username?: string;
  password?: string;
  fromQueryName: string;
  toQueryName: string;
  limitQueryName: string;
  accountsQueryName: string;
  dateFormat: string;
  accountNumbers: string[];
  defaultLookbackDays?: number;
  defaultLimit?: number;
  syncIntervalMinutes?: number;
};

export type OneCIntegrationStatusResponse =
  Partial<OneCIntegrationConfigPayload> & {
    connected?: boolean;
    isConnected?: boolean;
    enabled?: boolean;
    hasApiKey?: boolean;
    hasBearerToken?: boolean;
    hasPassword?: boolean;
    lastSyncAt?: string | null;
    lastSuccessfulSyncAt?: string | null;
    lastSyncStatus?: string | null;
    lastErrorMessage?: string | null;
    message?: string;
    settings?: Partial<OneCIntegrationConfigPayload>;
    config?: Partial<OneCIntegrationConfigPayload>;
    configuration?: Partial<OneCIntegrationConfigPayload>;
    connection?: Partial<OneCIntegrationConfigPayload>;
    auth?: {
      type?: string;
      authType?: string;
      apiKeyHeaderName?: string;
      username?: string;
      hasApiKey?: boolean;
      hasBearerToken?: boolean;
      hasPassword?: boolean;
    };
    queryNames?: {
      from?: string;
      to?: string;
      limit?: string;
      accounts?: string;
      fromQueryName?: string;
      toQueryName?: string;
      limitQueryName?: string;
      accountsQueryName?: string;
    };
    secrets?: {
      hasApiKey?: boolean;
      hasBearerToken?: boolean;
      hasPassword?: boolean;
    };
  };

export type OneCIntegrationTestResponse = {
  success?: boolean;
  message?: string;
  [key: string]: unknown;
};

export type OneCIntegrationConnectResponse = {
  success?: boolean;
  message?: string;
  [key: string]: unknown;
};

export type OneCIntegrationSyncRequest = {
  from?: string;
  to?: string;
  accountNumbers?: string[];
  limit?: number;
};

export type OneCIntegrationSyncResponse = {
  success?: boolean;
  message?: string;
  operationsLoaded?: number;
  accountsProcessed?: number;
  from?: string;
  to?: string;
  [key: string]: unknown;
};

export type OneCIntegrationDisconnectResponse = {
  success?: boolean;
  message?: string;
};

export class OneCIntegrationApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "OneCIntegrationApiError";
    this.status = status;
  }
}

function getPayloadMessage(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as {
    message?: unknown;
    error?: unknown;
    title?: unknown;
  };

  for (const value of [data.message, data.error, data.title]) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

async function requestJson<T>(
  input: string,
  init: RequestInit,
  fallbackError: string,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(input, {
      credentials: "same-origin",
      ...init,
    });
  } catch {
    throw new Error(fallbackError);
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new OneCIntegrationApiError(
      getPayloadMessage(payload) ?? fallbackError,
      response.status,
    );
  }

  return payload as T;
}

export function getOneCIntegrationStatus(signal?: AbortSignal) {
  return requestJson<OneCIntegrationStatusResponse>(
    "/api/one-c-integration/status",
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить статус подключения 1С.",
  );
}

export function testOneCIntegrationConnection(
  payload: OneCIntegrationConfigPayload,
) {
  return requestJson<OneCIntegrationTestResponse>(
    "/api/one-c-integration/test-connection",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Не удалось проверить подключение 1С.",
  );
}

export function connectOneCIntegration(payload: OneCIntegrationConfigPayload) {
  return requestJson<OneCIntegrationConnectResponse>(
    "/api/one-c-integration/connect",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Не удалось сохранить подключение 1С.",
  );
}

export function syncOneCIntegrationNow(payload: OneCIntegrationSyncRequest) {
  return requestJson<OneCIntegrationSyncResponse>(
    "/api/one-c-integration/sync-now",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Не удалось запустить синхронизацию 1С.",
  );
}

export function disconnectOneCIntegration() {
  return requestJson<OneCIntegrationDisconnectResponse>(
    "/api/one-c-integration/disconnect",
    { method: "DELETE" },
    "Не удалось отключить интеграцию 1С.",
  );
}
