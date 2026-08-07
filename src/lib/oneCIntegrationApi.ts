"use client";

export type OneCAuthType = "none" | "apiKey" | "bearer" | "basic";
export type OneCSyncStatus =
  | "Pending"
  | "Running"
  | "Completed"
  | "CompletedWithErrors"
  | "Failed"
  | "Cancelled";

export type OneCIntegrationConfigPayload = {
  baseUrl: string;
  statementsPath: string;
  organizationsPath: string;
  chartOfAccountsPath: string;
  entriesPath: string;
  documentsPath: string;
  balancesPath: string;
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
  organizationExternalId?: string;
  organizationName?: string;
  configurationName?: string;
  syncPeriodStart?: string;
  syncPeriodEnd?: string;
  autoSyncEnabled?: boolean;
};

export type OneCSyncSession = {
  id: string;
  connectionId: string;
  organizationExternalId?: string | null;
  status: OneCSyncStatus;
  stage: string;
  percent: number;
  totalRecords: number;
  processedRecords: number;
  createdRecords: number;
  updatedRecords: number;
  skippedRecords: number;
  errorCount: number;
  requestedFrom?: string | null;
  requestedTo?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  currentOperation?: string | null;
  lastError?: string | null;
};

export type OneCIntegrationStatusResponse =
  Partial<OneCIntegrationConfigPayload> & {
    connected?: boolean;
    enabled?: boolean;
    connectionId?: string;
    hasApiKey?: boolean;
    hasBearerToken?: boolean;
    hasPassword?: boolean;
    connectedAt?: string | null;
    updatedAt?: string | null;
    lastSyncAt?: string | null;
    lastSuccessAt?: string | null;
    lastError?: string | null;
    activeSync?: OneCSyncSession | null;
  };

export type OneCOrganization = {
  externalId: string;
  name: string;
  fullName?: string | null;
  inn?: string | null;
  kpp?: string | null;
  isActive?: boolean;
  isMarkedForDeletion?: boolean;
};

export type OneCSubcontoType = {
  externalId?: string | null;
  name: string;
  valueType?: string | null;
  isRequired?: boolean;
};

export type OneCAccountSelection = {
  accountExternalId: string;
  accountCode: string;
  isEnabled: boolean;
  includeChildren: boolean;
  autoIncludeNewChildren: boolean;
  notifyAboutNewChildren: boolean;
  loadEntries: boolean;
  loadDocuments: boolean;
  loadBalances: boolean;
  loadTurnovers: boolean;
  loadSubconto: boolean;
  loadCounterparties: boolean;
  loadContracts: boolean;
  loadNomenclature: boolean;
  loadDepartments: boolean;
  loadCurrencyData: boolean;
  loadQuantityData: boolean;
  loadFrom?: string | null;
  useInJournal: boolean;
  useInCashFlow: boolean;
  useInProfitAndLoss: boolean;
  useInBalance: boolean;
  useInReceivables: boolean;
  useInPayables: boolean;
};

export type OneCAccount = {
  externalId: string;
  code: string;
  name: string;
  fullName?: string | null;
  parentExternalId?: string | null;
  level: number;
  path?: string | null;
  accountType?: string | null;
  isGroup: boolean;
  isOffBalance: boolean;
  hasCurrencyAccounting: boolean;
  hasQuantityAccounting: boolean;
  canBeSelected: boolean;
  subcontoTypes: OneCSubcontoType[];
  isActive: boolean;
  isMarkedForDeletion: boolean;
  selection?: OneCAccountSelection | null;
};

export type OneCAccountSettingsRequest = {
  organizationExternalId: string;
  periodStart?: string;
  periodEnd?: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes?: number;
  accounts: OneCAccountSelection[];
};

export type OneCStartSyncRequest = {
  organizationExternalId?: string;
  dateFrom?: string;
  dateTo?: string;
  accountCodes?: string[];
};

export type OneCPagedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};

export type OneCEntryRow = {
  id: string;
  entry_date?: string;
  document_date?: string | null;
  document_number?: string | null;
  debit_account_code?: string;
  credit_account_code?: string;
  amount?: number;
  currency?: string | null;
  counterparty_name?: string | null;
  description?: string | null;
  posting_status?: string | null;
  registrar?: string | null;
  error_message?: string | null;
  is_matched?: boolean;
};

export type OneCBalanceRow = {
  id: string;
  account_code?: string;
  sub_account_code?: string | null;
  period_start?: string;
  period_end?: string;
  opening_debit?: number;
  opening_credit?: number;
  debit_turnover?: number;
  credit_turnover?: number;
  closing_debit?: number;
  closing_credit?: number;
  currency?: string | null;
};

export type OneCErrorRow = {
  id: string;
  sessionId?: string | null;
  stage: string;
  externalId?: string | null;
  message: string;
  createdAt: string;
  isResolved: boolean;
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

function withQuery(path: string, query?: Record<string, unknown>) {
  if (!query) {
    return path;
  }

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }
    params.set(key, String(value));
  }

  const queryString = params.toString();
  return queryString ? `${path}?${queryString}` : path;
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
  return requestJson<{ success?: boolean; message?: string }>(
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
  return requestJson<{ success?: boolean; status?: OneCIntegrationStatusResponse }>(
    "/api/one-c-integration/connect",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Не удалось сохранить подключение 1С.",
  );
}

export function refreshOneCOrganizations() {
  return requestJson<OneCOrganization[]>(
    "/api/one-c-integration/organizations",
    { method: "POST" },
    "Не удалось получить организации из 1С.",
  );
}

export function getStoredOneCOrganizations(signal?: AbortSignal) {
  return requestJson<OneCOrganization[]>(
    "/api/one-c-integration/stored-organizations",
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить сохраненные организации 1С.",
  );
}

export function refreshOneCChartOfAccounts(organizationExternalId: string) {
  return requestJson<OneCAccount[]>(
    withQuery("/api/one-c-integration/chart-of-accounts", {
      organizationExternalId,
    }),
    { method: "POST" },
    "Не удалось получить план счетов из 1С.",
  );
}

export function getStoredOneCChartOfAccounts(
  organizationExternalId: string,
  signal?: AbortSignal,
) {
  return requestJson<OneCAccount[]>(
    withQuery("/api/one-c-integration/stored-chart-of-accounts", {
      organizationExternalId,
    }),
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить сохраненный план счетов 1С.",
  );
}

export function saveOneCAccountSettings(payload: OneCAccountSettingsRequest) {
  return requestJson<{ success: boolean; selectedAccounts: number }>(
    "/api/one-c-integration/save-account-settings",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Не удалось сохранить настройки счетов 1С.",
  );
}

export function startOneCSync(payload: OneCStartSyncRequest) {
  return requestJson<OneCSyncSession>(
    "/api/one-c-integration/sync",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Не удалось запустить синхронизацию 1С.",
  );
}

export function getOneCSyncStatus(sessionId: string, signal?: AbortSignal) {
  return requestJson<OneCSyncSession>(
    withQuery("/api/one-c-integration/sync-status", { sessionId }),
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить статус синхронизации 1С.",
  );
}

export function getOneCSyncHistory(limit = 20, signal?: AbortSignal) {
  return requestJson<OneCSyncSession[]>(
    withQuery("/api/one-c-integration/sync-history", { limit }),
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить историю синхронизации 1С.",
  );
}

export function retryOneCSync(sessionId: string) {
  return requestJson<OneCSyncSession>(
    withQuery("/api/one-c-integration/retry", { sessionId }),
    { method: "POST" },
    "Не удалось повторить синхронизацию 1С.",
  );
}

export function getOneCEntries(query?: Record<string, unknown>, signal?: AbortSignal) {
  return requestJson<OneCPagedResult<OneCEntryRow>>(
    withQuery("/api/one-c-integration/entries", query),
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить проводки 1С.",
  );
}

export function getOneCBalances(query?: Record<string, unknown>, signal?: AbortSignal) {
  return requestJson<OneCPagedResult<OneCBalanceRow>>(
    withQuery("/api/one-c-integration/balances", query),
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить остатки и обороты 1С.",
  );
}

export function getOneCErrors(query?: Record<string, unknown>, signal?: AbortSignal) {
  return requestJson<OneCPagedResult<OneCErrorRow>>(
    withQuery("/api/one-c-integration/errors", query),
    { method: "GET", cache: "no-store", signal },
    "Не удалось получить ошибки синхронизации 1С.",
  );
}

export function disconnectOneCIntegration() {
  return requestJson<{ success?: boolean; message?: string }>(
    "/api/one-c-integration/disconnect",
    { method: "DELETE" },
    "Не удалось отключить интеграцию 1С.",
  );
}
