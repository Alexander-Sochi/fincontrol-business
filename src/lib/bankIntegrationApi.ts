export const BANK_OAUTH_PROVIDERS = [
  "tbank",
  "modulbank",
  "raiffeisen",
  "wb-bank",
  "sber",
  "alfa",
  "tochka",
  "vtb",
  "zenmoney",
] as const;

export type BankOAuthProvider = (typeof BANK_OAUTH_PROVIDERS)[number];

export type BankOAuthStatusResponse = {
  connected: boolean;
  useSandbox: boolean;
  hasAccessToken: boolean;
  hasRefreshToken?: boolean;
  accessTokenExpired: boolean;
  connectionSource?: string | null;
  maskedAccessToken?: string | null;
  connectedAt?: string | null;
  expiresAt?: string | null;
  updatedAt?: string | null;
};

export type BankOAuthStatus = {
  connected: boolean;
  useSandbox: boolean;
  hasAccessToken: boolean;
  hasRefreshToken: boolean;
  accessTokenExpired: boolean;
  connectionSource: string | null;
  maskedAccessToken: string | null;
  connectedAt: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
};

export type BankOAuthConnectResponse = {
  authUrl: string;
  stateExpiresAt: string;
};

export type BankOAuthDisconnectResponse = {
  success: boolean;
};

export type WbBankSyncRequest = {
  from: string;
  to?: string;
  accountNumbers?: string[];
  limit?: number;
};

export type WbBankSyncResponse = {
  accountsProcessed: number;
  operationsLoaded: number;
  from: string;
  to: string;
};

export type BankStatementSyncStatusValue =
  | "queued"
  | "running"
  | "retry_scheduled"
  | "succeeded"
  | "failed"
  | "cancelled";

export type BankStatementSyncOAuthStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "unavailable";

export type BankStatementSyncStatus = {
  jobId: number;
  bankCode: string;
  status: BankStatementSyncStatusValue;
  message?: string | null;
  progressPercent?: number | null;
  completedChunks?: number | null;
  totalChunks?: number | null;
  estimatedSecondsRemaining?: number | null;
  estimatedCompletionAt?: string | null;
  nextRetryAt?: string | null;
};

export class BankApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BankApiError";
    this.status = status;
  }
}

function getPayloadMessage(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as {
    error?: unknown;
    message?: unknown;
    title?: unknown;
  };

  for (const value of [data.message, data.error, data.title]) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

export function getRussianBankErrorMessage(value: unknown, fallback: string) {
  const message = value instanceof Error ? value.message : value;

  if (
    typeof message === "string" &&
    message.trim() &&
    /[А-Яа-яЁё]/.test(message)
  ) {
    return message.trim();
  }

  return fallback;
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
    throw new BankApiError(
      getRussianBankErrorMessage(getPayloadMessage(payload), fallbackError),
      response.status,
    );
  }

  return payload as T;
}

export function normalizeBankOAuthStatus(
  payload: BankOAuthStatusResponse,
): BankOAuthStatus {
  return {
    connected: Boolean(payload.connected),
    useSandbox: Boolean(payload.useSandbox),
    hasAccessToken: Boolean(payload.hasAccessToken),
    hasRefreshToken: Boolean(payload.hasRefreshToken),
    accessTokenExpired: Boolean(payload.accessTokenExpired),
    connectionSource:
      typeof payload.connectionSource === "string"
        ? payload.connectionSource
        : null,
    maskedAccessToken:
      typeof payload.maskedAccessToken === "string"
        ? payload.maskedAccessToken
        : null,
    connectedAt:
      typeof payload.connectedAt === "string" ? payload.connectedAt : null,
    expiresAt: typeof payload.expiresAt === "string" ? payload.expiresAt : null,
    updatedAt: typeof payload.updatedAt === "string" ? payload.updatedAt : null,
  };
}

export function getBankOAuthStatus(provider: BankOAuthProvider) {
  return requestJson<BankOAuthStatusResponse>(
    `/api/bank-oauth/${provider}/status`,
    { method: "GET", cache: "no-store" },
    "Не удалось получить статус подключения банка.",
  );
}

export function connectBankOAuth(provider: BankOAuthProvider) {
  return requestJson<BankOAuthConnectResponse>(
    `/api/bank-oauth/${provider}/connect`,
    { method: "GET", cache: "no-store" },
    "Не удалось начать подключение банка.",
  );
}

export function disconnectBankOAuth(provider: BankOAuthProvider) {
  return requestJson<BankOAuthDisconnectResponse>(
    `/api/bank-oauth/${provider}/disconnect`,
    { method: "DELETE" },
    "Не удалось отключить банк.",
  );
}

export function createWbBankSyncRequest(now = new Date()): WbBankSyncRequest {
  const from = new Date(now);
  from.setUTCDate(from.getUTCDate() - 30);

  return {
    from: from.toISOString(),
    to: now.toISOString(),
  };
}

export function syncWbBankOperations(request: WbBankSyncRequest) {
  const body: WbBankSyncRequest = {
    from: request.from,
    ...(request.to ? { to: request.to } : {}),
    ...(request.accountNumbers?.length
      ? { accountNumbers: request.accountNumbers }
      : {}),
    ...(typeof request.limit === "number" ? { limit: request.limit } : {}),
  };

  return requestJson<WbBankSyncResponse>(
    "/api/bank-oauth/wb-bank/sync",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    "Не удалось загрузить операции WB Банка.",
  );
}

export function getBankStatementSyncStatus(jobId: number, signal?: AbortSignal) {
  return requestJson<BankStatementSyncStatus>(
    `/api/bank-statements/sync-status/${jobId}`,
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить статус загрузки выписок.",
  );
}

export function getSafeOAuthRedirectUrl(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    const url = new URL(value.trim());

    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
