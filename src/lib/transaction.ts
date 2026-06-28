import {
  TransactionLogData,
  TransactionLogDataModifyState,
  DirectionItemData,
  TreeItemData,
  AdditionalDataTransaction,
} from "@/types/types";
import { toast } from "sonner";
import { Guid } from "guid-typescript";
import { statusData } from "@/app/data-input/journal/TransactionLog/TransactionLog";
import { fetchDirections, saveDirections } from "./directions";
import { normalizeDdsDirectoryTree } from "./ddsDirectorySystem";

const TOAST_IDS = {
  fetchTransactionData: "fetch-transaction-data",
  fetchTransactionDataWithDate: "fetch-transaction-data-with-date",
  bankSyncWarning: "transaction-bank-sync-warning",
  fetchAdditionalDataTransactions: "fetch-additional-data-transactions",
  sendTransactionData: "send-transaction-data",
  createTransactions: "create-transactions",
  updateTransactions: "update-transactions",
  deleteTransactions: "delete-transactions",
  importTransactionExcel: "transaction-import-excel",
  importTransactionTxt: "transaction-import-txt",
} as const;

export const NO_DIRECTION_LABEL = "Без направления";
export const NO_DIRECTION_SENTINEL = "__NO_DIRECTION__";

const flattenDDSDirectory = (arr: TreeItemData[]): TreeItemData[] => {
  const result: TreeItemData[] = [];

  const flatten = (items: TreeItemData[], depth = 0) => {
    items.forEach((item) => {
      const { children = [], ...rest } = item;

      if (depth > 0) {
        result.push({
          ...rest,
          children: [],
          activityType: rest.activityType,
          typeOfPayment: rest.typeOfPayment,
        });
      }

      if (children.length > 0) {
        flatten(children, depth + 1);
      }
    });
  };

  flatten(arr);
  return result;
};

const flattenDirections = (arr: DirectionItemData[]): DirectionItemData[] => {
  const result: DirectionItemData[] = [];

  const flatten = (items: DirectionItemData[]) => {
    items.forEach((item) => {
      const { children = [], ...rest } = item;
      result.push({ ...rest, children: [] });

      if (children.length > 0) {
        flatten(children);
      }
    });
  };

  flatten(arr);
  return result;
};

const normalizeDirectionName = (value: string) =>
  value.trim().toLocaleLowerCase("ru-RU");

export const findNoDirectionId = (
  directions: DirectionItemData[] = [],
): string | null =>
  directions.find(
    (direction) =>
      !direction.isDeleted &&
      normalizeDirectionName(direction.name) ===
        normalizeDirectionName(NO_DIRECTION_LABEL),
  )?.id ?? null;

export const getDirectionDisplayName = (
  directions: DirectionItemData[] | undefined,
  directionsId: string | null | undefined,
) => {
  if (!directionsId?.trim()) {
    return NO_DIRECTION_LABEL;
  }

  return (
    directions?.find((direction) => direction.id === directionsId)?.name ??
    NO_DIRECTION_LABEL
  );
};

const createNoDirectionItem = (): DirectionItemData => ({
  id: Guid.create().toString(),
  name: NO_DIRECTION_LABEL,
  isGroup: true,
  isDeleted: false,
  children: [],
});

export const ensureNoDirectionId = async (): Promise<string | null> => {
  const directionsTree = await fetchDirections();

  if (!directionsTree) {
    return null;
  }

  const existingId = findNoDirectionId(flattenDirections(directionsTree));

  if (existingId) {
    return existingId;
  }

  // The backend requires a direction id, so create the shared fallback once.
  const nextDirections = [...directionsTree, createNoDirectionItem()];
  const isSaved = await saveDirections(
    nextDirections,
    directionsTree.length === 0,
  );

  if (!isSaved) {
    return null;
  }

  return findNoDirectionId(flattenDirections(nextDirections));
};

export const resolveDirectionIdForSave = async (
  directionsId: string | null | undefined,
  directions: DirectionItemData[] | undefined,
): Promise<string> => {
  const normalizedValue = directionsId?.trim() ?? "";

  if (normalizedValue.length > 0 && normalizedValue !== NO_DIRECTION_SENTINEL) {
    return normalizedValue;
  }

  return findNoDirectionId(directions) ?? (await ensureNoDirectionId()) ?? "";
};

type TransactionPayloadInput = Partial<TransactionLogDataModifyState> & {
  paymentDate: string;
  accountId: string;
  ddsDirectoryId: string;
  paymentAmount: number | string;
};

export const prepareTransactionPayload = (
  transaction: TransactionPayloadInput,
  options?: { forceNewId?: boolean },
): TransactionLogData => {
  const forceNewId = options?.forceNewId ?? false;
  const nextId =
    forceNewId || !transaction.id ? Guid.create().toString() : transaction.id;

  return {
    id: nextId,
    paymentDate: transaction.paymentDate,
    accountId: transaction.accountId,
    periodOpu: transaction.periodOpu ?? null,
    ddsDirectoryId: transaction.ddsDirectoryId,
    paymentAmount: Number(transaction.paymentAmount ?? 0),
    directionsId: transaction.directionsId ?? "",
    taxRateId: transaction.taxRateId ?? null,
    contractorsId: transaction.contractorsId ?? null,
    whatPayingFor: transaction.whatPayingFor?.trim()
      ? transaction.whatPayingFor.trim()
      : null,
    comment: transaction.comment?.trim() ? transaction.comment : null,
    isDeleted: transaction.isDeleted ?? false,
  };
};

const callbackDeleteKeys = (
  transaction: TransactionLogDataModifyState,
): TransactionLogData => {
  return prepareTransactionPayload(transaction, {
    forceNewId: transaction.status === statusData.added,
  });
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return fallback;
};

const showErrorToast = (title: string, description: string, id?: string) => {
  toast.error(title, {
    id,
    description,
  });
};

const showSuccessToast = (title: string, description: string, id?: string) => {
  toast.success(title, {
    id,
    description,
  });
};

const formatDateOnly = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export type BankSyncProviderResult = {
  provider: string | null;
  providerName: string;
  success: boolean;
  operationsLoaded: number | null;
  error: string | null;
  accountsProcessed: number | null;
};

export type BankSyncResult = {
  enabled?: boolean;
  success?: boolean;
  accountsProcessed?: number;
  operationsLoaded?: number;
  error?: string | null;
  from?: string | null;
  to?: string | null;
  providers?: BankSyncProviderResult[];
};

export type TransactionDateLoadResult = {
  transactions: TransactionLogData[];
  bankSync: BankSyncResult | null;
};

type SyncAndGetDateResponse = {
  bankSync?: BankSyncResult | null;
  transactions?: TransactionLogData[];
};

type FetchTransactionDateOptions = {
  syncBankStatements?: boolean;
  bankProviders?: string[];
};

const BANK_PROVIDER_LABELS: Record<string, string> = {
  tbank: "Т-Банк",
  modulbank: "Модульбанк",
  "wb-bank": "WB Банк",
  sber: "СберБизнес",
  alfa: "Альфа-Банк",
  tochka: "Точка Банк",
  vtb: "ВТБ",
  zenmoney: "ДзенМани",
};

const getNumberOrNull = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const getStringOrNull = (value: unknown) =>
  typeof value === "string" && value.trim() ? value : null;

const normalizeBankSyncProviderResult = (
  payload: unknown,
): BankSyncProviderResult | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as {
    provider?: unknown;
    providerName?: unknown;
    success?: unknown;
    operationsLoaded?: unknown;
    error?: unknown;
    accountsProcessed?: unknown;
  };
  const provider = getStringOrNull(data.provider);
  const providerName =
    getStringOrNull(data.providerName) ??
    (provider ? BANK_PROVIDER_LABELS[provider.toLowerCase()] : null) ??
    "Банк";

  return {
    provider,
    providerName,
    success: Boolean(data.success),
    operationsLoaded: getNumberOrNull(data.operationsLoaded),
    error: getStringOrNull(data.error),
    accountsProcessed: getNumberOrNull(data.accountsProcessed),
  };
};

const normalizeBankSyncResult = (payload: unknown): BankSyncResult | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  // Bank sync is best-effort: normalize partial provider results for warnings.
  const data = payload as BankSyncResult & { providers?: unknown };
  const providers = Array.isArray(data.providers)
    ? data.providers
        .map(normalizeBankSyncProviderResult)
        .filter((item): item is BankSyncProviderResult => Boolean(item))
    : [];

  return {
    enabled: data.enabled,
    success: data.success,
    accountsProcessed: data.accountsProcessed,
    operationsLoaded: data.operationsLoaded,
    error: data.error,
    from: data.from,
    to: data.to,
    providers,
  };
};

const normalizeSyncAndGetDateResponse = (
  payload: unknown,
): SyncAndGetDateResponse => {
  if (Array.isArray(payload)) {
    return { transactions: payload as TransactionLogData[] };
  }

  if (!payload || typeof payload !== "object") {
    return { transactions: [] };
  }

  const data = payload as SyncAndGetDateResponse;

  return {
    bankSync: normalizeBankSyncResult(data.bankSync),
    transactions: Array.isArray(data.transactions) ? data.transactions : [],
  };
};

const getBankSyncWarningDescription = (bankSync: BankSyncResult) => {
  const failedProviders =
    bankSync.providers?.filter((provider) => !provider.success) ?? [];

  if (failedProviders.length) {
    return failedProviders
      .map(
        (provider) =>
          `${provider.providerName}: ${provider.error ?? "причина не указана"}`,
      )
      .join("\n");
  }

  return bankSync.error ?? "Причина не указана.";
};

type TransactionMutationOptions = {
  method: "POST" | "PUT";
  transactions: TransactionLogData[];
  successTitle: string;
  successDescription: string;
  errorTitle: string;
  fallbackError: string;
  toastId: string;
};

const mutateTransactions = async ({
  method,
  transactions,
  successTitle,
  successDescription,
  errorTitle,
  fallbackError,
  toastId,
}: TransactionMutationOptions) => {
  try {
    const res = await fetch("/api/transaction", {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(transactions),
    });

    if (!res.ok) {
      const errorPayload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      throw new Error(errorPayload?.error ?? fallbackError);
    }

    showSuccessToast(successTitle, successDescription, toastId);
  } catch (error) {
    console.error(`Transaction ${method} error:`, error);

    showErrorToast(errorTitle, getErrorMessage(error, fallbackError), toastId);

    throw error;
  }
};

export const createTransactions = async (transactions: TransactionLogData[]) =>
  mutateTransactions({
    method: "POST",
    transactions,
    successTitle: "Операция сохранена",
    successDescription: "Запись сразу добавлена в журнал операций.",
    errorTitle: "Не удалось сохранить операцию",
    fallbackError: "Не удалось добавить новую операцию в журнал.",
    toastId: TOAST_IDS.createTransactions,
  });

export const updateTransactions = async (transactions: TransactionLogData[]) =>
  mutateTransactions({
    method: "PUT",
    transactions,
    successTitle: "Операция сохранена",
    successDescription: "Изменения сразу применены в журнале операций.",
    errorTitle: "Не удалось сохранить изменения",
    fallbackError: "Не удалось обновить запись журнала операций.",
    toastId: TOAST_IDS.updateTransactions,
  });

export const deleteTransactions = async (ids: string[]) => {
  try {
    const res = await fetch("/api/transaction", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(ids),
    });

    if (!res.ok) {
      const errorPayload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      throw new Error(
        errorPayload?.error ?? "Не удалось удалить записи журнала операций.",
      );
    }

    showSuccessToast(
      "Удаление выполнено",
      `Удалено записей: ${ids.length}.`,
      TOAST_IDS.deleteTransactions,
    );
  } catch (error) {
    console.error("Transaction DELETE error:", error);

    showErrorToast(
      "Не удалось удалить записи",
      getErrorMessage(error, "Не удалось удалить записи журнала операций."),
      TOAST_IDS.deleteTransactions,
    );

    throw error;
  }
};

export const fetchTransactionData = async () => {
  try {
    const res = await fetch("/api/transaction", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные журнала операций.");
    }

    return await res.json();
  } catch (error) {
    console.error("fetchTransactionData error:", error);

    const message = getErrorMessage(
      error,
      "Не удалось получить данные журнала операций.",
    );

    showErrorToast("Ошибка загрузки", message, TOAST_IDS.fetchTransactionData);
    throw error;
  }
};

export const fetchTransactionDataWithDate = async (
  dateFrom: Date,
  dateTo: Date,
  options: FetchTransactionDateOptions = {},
): Promise<TransactionDateLoadResult> => {
  try {
    const formattedDateFrom = formatDateOnly(dateFrom);
    const formattedDateTo = formatDateOnly(dateTo);
    const syncBankStatements = options.syncBankStatements ?? true;
    const bankProviders = options.bankProviders ?? [
      "tbank",
      "modulbank",
      "wb-bank",
      "sber",
      "alfa",
      "tochka",
      "vtb",
      "zenmoney",
    ];
    // Dates stay in both URL and body while older clients are still supported.
    const requestBody: {
      dateFrom: string;
      dateTo: string;
      syncBankStatements: boolean;
      bankProviders?: string[];
    } = {
      dateFrom: formattedDateFrom,
      dateTo: formattedDateTo,
      syncBankStatements,
    };

    if (syncBankStatements && bankProviders.length) {
      requestBody.bankProviders = bankProviders;
    }

    const res = await fetch(
      `/api/transaction/GetDate/${formattedDateFrom}/${formattedDateTo}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      },
    );

    if (!res.ok) {
      throw new Error(
        "Не удалось получить данные журнала операций за выбранный период.",
      );
    }

    const payload = normalizeSyncAndGetDateResponse(await res.json());

    if (payload.bankSync?.success === false) {
      toast.warning("Журнал загружен, но часть банков не обновилась", {
        id: TOAST_IDS.bankSyncWarning,
        description: getBankSyncWarningDescription(payload.bankSync),
      });
    }

    return {
      transactions: payload.transactions ?? [],
      bankSync: payload.bankSync ?? null,
    };
  } catch (error) {
    console.error("fetchTransactionDataWithDate error:", error);

    const message = getErrorMessage(
      error,
      "Не удалось получить данные журнала операций за выбранный период.",
    );

    showErrorToast(
      "Ошибка загрузки",
      message,
      TOAST_IDS.fetchTransactionDataWithDate,
    );
    throw error;
  }
};

export const fetchAdditionalDataTransactions = async (): Promise<
  Partial<AdditionalDataTransaction>
> => {
  try {
    const resAccounts = await fetch("/api/accountsInformation", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const resDDSDirectorys = await fetch("/api/DDSDirectory", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const resDirections = await fetch("/api/directions", {
      method: "GET",
    });

    const resTaxRate = await fetch("/api/taxRate", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const resContractors = await fetch("/api/contractors", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (
      !resAccounts.ok ||
      !resDDSDirectorys.ok ||
      !resDirections.ok ||
      !resTaxRate.ok ||
      !resContractors.ok
    ) {
      throw new Error("Не удалось получить дополнительные данные по журналу.");
    }

    const [accounts, ddsDirectory, directions, taxRate, contractors] =
      await Promise.all([
        resAccounts.json(),
        resDDSDirectorys.json(),
        resDirections.json(),
        resTaxRate.json(),
        resContractors.json(),
      ]);

    const additionalData: Partial<AdditionalDataTransaction> = {
      accounts,
      taxRate,
      ddsDirectory: flattenDDSDirectory(
        normalizeDdsDirectoryTree(ddsDirectory),
      ),
      directions: flattenDirections(directions),
      contractors,
    };

    return additionalData;
  } catch (error) {
    console.error("fetchAdditionalDataTransactions error:", error);

    const message = getErrorMessage(
      error,
      "Не удалось получить дополнительные данные по журналу.",
    );

    showErrorToast(
      "Ошибка загрузки",
      message,
      TOAST_IDS.fetchAdditionalDataTransactions,
    );

    throw error;
  }
};

export const sendTransactionData = async (
  transactionData: Array<TransactionLogDataModifyState>,
  setData: (data: TransactionLogDataModifyState[]) => void,
): Promise<"success" | "error"> => {
  try {
    let nextData = [...transactionData];

    const changedTransactions = nextData
      .filter((transaction) => transaction.status === statusData.edited)
      .map(callbackDeleteKeys);

    const addedTransactions = nextData
      .filter((transaction) => transaction.status === statusData.added)
      .map(callbackDeleteKeys);

    const deletedTransactions = nextData
      .filter((transaction) => transaction.status === statusData.deleted)
      .map((transaction) => transaction.id);

    if (changedTransactions.length) {
      // Save in batches by status so the UI can keep optimistic rows consistent.
      const resPut = await fetch("/api/transaction", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(changedTransactions),
      });

      if (!resPut.ok) {
        console.error("PUT request failed with status:", resPut.status);
        throw new Error("Не удалось обновить существующие записи.");
      }

      nextData = nextData.map((item) => {
        if (item.status === statusData.edited) {
          return { ...item, status: statusData.unchanged };
        }
        return item;
      });

      setData(nextData);
    }

    if (addedTransactions.length) {
      const resPost = await fetch("/api/transaction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(addedTransactions),
      });

      if (!resPost.ok) {
        console.error("POST request failed with status:", resPost.status);
        throw new Error("Не удалось добавить записи.");
      }

      nextData = nextData.map((item) => {
        if (item.status === statusData.added) {
          return { ...item, status: statusData.unchanged };
        }
        return item;
      });

      setData(nextData);
    }

    if (deletedTransactions.length) {
      const resDelete = await fetch("/api/transaction", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(deletedTransactions),
      });

      if (!resDelete.ok) {
        console.error("DELETE request failed with status:", resDelete.status);
        throw new Error("Не удалось удалить записи.");
      }

      nextData = nextData.map((item) => {
        if (item.status === statusData.deleted) {
          return { ...item, status: statusData.unchanged };
        }
        return item;
      });

      setData(nextData);
    }

    showSuccessToast(
      "Изменения сохранены",
      "Данные журнала операций успешно отправлены.",
      TOAST_IDS.sendTransactionData,
    );

    return "success";
  } catch (error) {
    console.error("sendTransaction error:", error);

    const message = getErrorMessage(
      error,
      "Произошла ошибка при сохранении данных.",
    );

    showErrorToast(
      "Не удалось сохранить изменения",
      message,
      TOAST_IDS.sendTransactionData,
    );

    return "error";
  }
};

export const importTransactionExcel = async (file: File): Promise<void> => {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const res = await fetch("/api/transaction/import", {
      method: "POST",
      body: formData,
    });

    const data: { error?: string; message?: string } = await res
      .json()
      .catch(() => ({}));

    if (!res.ok) {
      throw new Error(
        data.error ?? data.message ?? "Не удалось импортировать Excel файл.",
      );
    }

    toast.success(data.message ?? "Excel файл успешно импортирован.", {
      id: TOAST_IDS.importTransactionExcel,
    });
  } catch (error) {
    console.error("importTransactionExcel error:", error);

    toast.error(
      getErrorMessage(error, "Не удалось импортировать Excel файл."),
      {
        id: TOAST_IDS.importTransactionExcel,
      },
    );
  }
};

export const importTransactionTxt = async (
  file: File,
): Promise<"success" | "error"> => {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const res = await fetch("/api/transaction/import-txt", {
      method: "POST",
      body: formData,
    });

    const data: { error?: string; message?: string } = await res
      .json()
      .catch(() => ({}));

    if (!res.ok) {
      const message =
        data.error ?? data.message ?? "Не удалось импортировать TXT файл.";

      toast.error("Ошибка импорта TXT", {
        id: TOAST_IDS.importTransactionTxt,
        description: message,
      });

      return "error";
    }

    toast.success("Импорт TXT завершён", {
      id: TOAST_IDS.importTransactionTxt,
      description: data.message ?? "TXT файл успешно импортирован.",
    });

    return "success";
  } catch (error) {
    console.error("importTransactionTxt error:", error);

    toast.error("Ошибка импорта TXT", {
      id: TOAST_IDS.importTransactionTxt,
      description: getErrorMessage(error, "Не удалось импортировать TXT файл."),
    });

    return "error";
  }
};
