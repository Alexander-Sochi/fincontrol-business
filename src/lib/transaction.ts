import {
  TransactionLogData,
  TransactionLogDataModifyState,
  DirectionItemData,
  TreeItemData,
  AdditionalDataTransaction
} from "@/types/types";
import { toast } from "sonner";
import { Guid } from "guid-typescript";
import { statusData } from "@/app/data-input/journal/TransactionLog/TransactionLog"

const flattenDDSDirectory = (arr: TreeItemData[]): TreeItemData[] => {
  const result: TreeItemData[] = [];

  const flatten = (items: TreeItemData[], depth: number = 0) => {
    items.forEach(item => {
      const { children = [], ...rest } = item;

      if (depth > 0) {
        result.push({ ...rest, children: [], activityType: rest.activityType, typeOfPayment: rest.typeOfPayment });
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
    items.forEach(item => {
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

const callbackDeleteKeys = (transaction: TransactionLogDataModifyState): TransactionLogData => {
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
    isDeleted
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

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные журнала операций.");
    console.error("fetchTransactionData error: ", error);
    throw error;
  }
};
const formatDateOnly = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const fetchTransactionDataWithDate = async (
  dateFrom: Date,
  dateTo: Date
) => {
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
    throw new Error("Не удалось получить данные журнала операций.");
  }

  return res.json();
};


export const fetchAdditionalDataTransactions = async (): Promise<Partial<AdditionalDataTransaction>> => {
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

    if (!resAccounts.ok || !resDDSDirectorys.ok || !resDirections.ok || !resTaxRate.ok) {
      throw new Error("Не удалось получить дополнительные данные по журналу");
    }

    const [accounts, ddsDirectory, directions, taxRate, contractors] = await Promise.all([
      resAccounts.json(),
      resDDSDirectorys.json(),
      resDirections.json(),
      resTaxRate.json(),
      resContractors.json()
    ]);

    const additionalData: Partial<AdditionalDataTransaction> = {
      accounts,
      taxRate,
      ddsDirectory: flattenDDSDirectory(ddsDirectory),
      directions: flattenDirections(directions),
      contractors: contractors
    };

    return additionalData;

  } catch (error) {
    console.error("fetchAdditionalDataTransactions error: ", error);
    throw error;
  }
}
export const sendTransactionData = async (transactionData: Array<TransactionLogDataModifyState>, setData: (data: TransactionLogDataModifyState[]) => void) => {
  let result = "success";
  try {
    const changedTransactions = transactionData
      .filter((transaction) => transaction.status === statusData.edited)
      .map(callbackDeleteKeys);

    const addedTransactions = transactionData
      .filter((transaction) => transaction.status === statusData.added)
      .map(callbackDeleteKeys);

    const deletedTransactions = transactionData
      .filter((transaction) => transaction.status === statusData.deleted)
      .map((transaction) => transaction.id);

    if (changedTransactions.length) {
      try {
        const resPut = await fetch("/api/transaction", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(changedTransactions)
        });
        if (!resPut.ok) {
          console.error("PUT request failed with status:", resPut.status);
          result = 'error';
          throw new Error("Не удалось обновить существующие записи.");
        }
        const newReadyData = transactionData.map((item) => {
          if (item.status === statusData.edited) {
            return { ...item, status: statusData.unchanged };
          }
          return item;
        });
        setData(newReadyData);


      } catch (putError) {
        console.error("PUT request error:", putError);
        throw putError;
      }
    }

    if (addedTransactions.length) {
      try {
        const resPost = await fetch("/api/transaction", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(addedTransactions)
        });

        if (!resPost.ok) {
          
          console.error("POST request failed with status:", resPost.status);
          result = 'error';
          throw new Error("Не удалось добавить записи.");
        }
         const newReadyData = transactionData.map((item) => {
          if (item.status === statusData.added) {
              return { ...item, status: statusData.unchanged };
          }
          return item;
           });
       setData(newReadyData);


      } catch (postError) {
        console.error("POST request error:", postError);
        throw postError;
      }
    }

    if (deletedTransactions.length) {
      try {
        const resDelete = await fetch("/api/transaction", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(deletedTransactions)
        });

        if (!resDelete.ok) {
          console.error("DELETE request failed with status:", resDelete.status);
          result = 'error';
          throw new Error("Не удалось удалить записи.");
        }
        const newReadyData = transactionData.map((item) => {
          if (item.status === statusData.deleted) {
            return { ...item, status: statusData.unchanged };
          }
          return item;
        });
        setData(newReadyData);

      } catch (deleteError) {
        console.error("DELETE request error:", deleteError);
        throw deleteError;
      }
    }

    toast.success("Данные успешно отправлены!");
  } catch (error) {
    console.error("sendTransaction: ", error);
    result = 'error';
    toast.error("Не удалось сохранить изменения.");
    throw error;
  } finally {
    return result;
  }
}



export const importTransactionExcel = async (file: File): Promise<void> => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/transaction/import", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const data: { error?: string } = await res.json();
    toast.error(data.error ?? "Ошибка импорта Excel");
    throw new Error(data.error);
  }

  toast.success("Excel файл успешно импортирован");
};

export const importTransactionTxt = async (file: File): Promise<void> => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/transaction/import-txt", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const data: { error?: string } = await res.json().catch(() => ({}));
    toast.error(data.error ?? "Ошибка импорта TXT");
    throw new Error(data.error ?? "Ошибка импорта TXT");
  }

  toast.success("TXT файл успешно импортирован");
};


