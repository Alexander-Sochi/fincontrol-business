import { getBankOAuthStatus } from "@/lib/bankIntegrationApi";

export type ReconciliationBank = {
  code: string;
  name: string;
  connected: boolean;
  supported: boolean;
};

export type ReconciliationAccountOption = {
  accountNumber: string;
  currency: string | null;
  name: string | null;
};

export type ReconciliationEntry = {
  id: string | null;
  accountNumber: string;
  date: string | null;
  amount: number | null;
  direction: string | null;
  sourceOperationId: string | null;
  documentNumber: string | null;
  description: string | null;
  category: string | null;
};

export type ReconciliationRow = {
  status: string;
  matchMethod: string | null;
  differences: string[];
  bank: ReconciliationEntry | null;
  platform: ReconciliationEntry | null;
};

export type ReconciliationAccount = {
  accountNumber: string;
  currency: string | null;
  bankOpeningBalance: number | null;
  bankClosingBalance: number | null;
  bankOperations: number;
  platformOperations: number;
  bankIncome: number;
  bankExpense: number;
  platformIncome: number;
  platformExpense: number;
};

export type ReconciliationResult = {
  bankCode: string;
  from: string;
  to: string;
  fetchedAtUtc: string;
  accounts: ReconciliationAccount[];
  summary: {
    bankOperations: number;
    platformOperations: number;
    matched: number;
    probableMatches: number;
    different: number;
    bankOnly: number;
    platformOnly: number;
    ambiguous: number;
    pendingExcluded: number;
  };
  rows: ReconciliationRow[];
};

async function readResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error || body.message || "Не удалось получить данные сверки.");
  }
  return body as T;
}

export async function getReconciliationBanks(): Promise<ReconciliationBank[]> {
  // Reconciliation currently supports Tochka. Use the same connection status
  // shown in bank settings, so another bank's status cannot hide this one.
  const status = await getBankOAuthStatus("tochka");
  return [{
    code: "tochka",
    name: "Точка Банк",
    connected: status.connected && status.hasAccessToken,
    supported: true,
  }];
}

export async function getReconciliationAccounts(
  bankCode: string,
): Promise<ReconciliationAccountOption[]> {
  return readResponse<ReconciliationAccountOption[]>(
    await fetch(
      "/api/bank-reconciliation/accounts?bankCode=" + encodeURIComponent(bankCode),
      { cache: "no-store" },
    ),
  );
}

export async function compareBankOperations(input: {
  bankCode: string;
  from: string;
  to: string;
  accountNumber?: string;
}): Promise<ReconciliationResult> {
  return readResponse<ReconciliationResult>(
    await fetch("/api/bank-reconciliation/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      cache: "no-store",
    }),
  );
}
