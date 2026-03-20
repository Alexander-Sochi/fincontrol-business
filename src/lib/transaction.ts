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

const TOAST_IDS = {
  fetchTransactionData: "fetch-transaction-data",
  fetchTransactionDataWithDate: "fetch-transaction-data-with-date",
  fetchAdditionalDataTransactions: "fetch-additional-data-transactions",
  sendTransactionData: "send-transaction-data",
  importTransactionExcel: "transaction-import-excel",
  importTransactionTxt: "transaction-import-txt",
} as const;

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

const callbackDeleteKeys = (
  transaction: TransactionLogDataModifyState
): TransactionLogData => {
  const {
    id,
    paymentDate,
    accountId,
    periodOpu,
    ddsDirectoryId,
    paymentAmount,
    directionsId,
    taxRateId,
    contractorsId,
    whatPayingFor,
    comment,
    isDeleted,
    status,
  } = transaction;

  let sendId = id;

  if (status === statusData.added) {
    sendId = Guid.create().toString();
  }

  return {
    id: sendId,
    paymentDate,
    accountId,
    periodOpu,
    ddsDirectoryId,
    paymentAmount,
    directionsId,
    taxRateId,
    contractorsId,
    whatPayingFor,
    comment,
    isDeleted,
  };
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

const showErrorToast = (
  title: string,
  description: string,
  id?: string
) => {
  toast.error(title, {
    id,
    description,
  });
};

const showSuccessToast = (
  title: string,
  description: string,
  id?: string
) => {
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
      "Не удалось получить данные журнала операций."
    );

    showErrorToast("Ошибка загрузки", message, TOAST_IDS.fetchTransactionData);
    throw error;
  }
};

export const fetchTransactionDataWithDate = async (
  dateFrom: Date,
  dateTo: Date
) => {
  try {
    const formattedDateFrom = formatDateOnly(dateFrom);
    const formattedDateTo = formatDateOnly(dateTo);

    const res = await fetch(
      `/api/transaction/GetDate/${formattedDateFrom}/${formattedDateTo}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!res.ok) {
      throw new Error(
        "Не удалось получить данные журнала операций за выбранный период."
      );
    }

    return await res.json();
  } catch (error) {
    console.error("fetchTransactionDataWithDate error:", error);

    const message = getErrorMessage(
      error,
      "Не удалось получить данные журнала операций за выбранный период."
    );

    showErrorToast(
      "Ошибка загрузки",
      message,
      TOAST_IDS.fetchTransactionDataWithDate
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
      ddsDirectory: flattenDDSDirectory(ddsDirectory),
      directions: flattenDirections(directions),
      contractors,
    };

    return additionalData;
  } catch (error) {
    console.error("fetchAdditionalDataTransactions error:", error);

    const message = getErrorMessage(
      error,
      "Не удалось получить дополнительные данные по журналу."
    );

    showErrorToast(
      "Ошибка загрузки",
      message,
      TOAST_IDS.fetchAdditionalDataTransactions
    );

    throw error;
  }
};

export const sendTransactionData = async (
  transactionData: Array<TransactionLogDataModifyState>,
  setData: (data: TransactionLogDataModifyState[]) => void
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
      TOAST_IDS.sendTransactionData
    );

    return "success";
  } catch (error) {
    console.error("sendTransaction error:", error);

    const message = getErrorMessage(
      error,
      "Произошла ошибка при сохранении данных."
    );

    showErrorToast(
      "Не удалось сохранить изменения",
      message,
      TOAST_IDS.sendTransactionData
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
        data.error ?? data.message ?? "Не удалось импортировать Excel файл."
      );
    }

    toast.success(data.message ?? "Excel файл успешно импортирован.", {
      id: TOAST_IDS.importTransactionExcel,
    });
  } catch (error) {
    console.error("importTransactionExcel error:", error);

    toast.error(getErrorMessage(error, "Не удалось импортировать Excel файл."), {
      id: TOAST_IDS.importTransactionExcel,
    });
  }
};

export const importTransactionTxt = async (
  file: File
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
      description: getErrorMessage(
        error,
        "Не удалось импортировать TXT файл."
      ),
    });

    return "error";
  }
};