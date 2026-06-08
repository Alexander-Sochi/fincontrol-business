import { Guid } from "guid-typescript";
import { toast } from "sonner";

import { AccountInformationsData } from "@/types/types";

const normalizeAccountInformation = (item: unknown): AccountInformationsData => {
  const record = item as Record<string, unknown>;

  return {
    ...record,
    id: String(record.id ?? ""),
    name: String(record.name ?? ""),
    bankName: String(record.bankName ?? ""),
    bic: String(record.bic ?? ""),
    correspondentAccount: String(record.correspondentAccount ?? ""),
    accountNumber: String(record.accountNumber ?? ""),
    remainder: Number(record.remainder ?? 0),
    balanceDate: String(record.balanceDate ?? ""),
    isDeleted: Boolean(record.isDeleted),
    balanceFromDdsReportChangedAt:
      record.balanceFromDdsReportChangedAt ??
      record.BalanceFromDdsReportChangedAt ??
      null,
    lastBalanceChangedAt:
      record.lastBalanceChangedAt ?? record.LastBalanceChangedAt ?? null,
  } as AccountInformationsData;
};

const toFiniteNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalizedValue = value.replace(",", ".").trim();

    if (!normalizedValue) {
      return null;
    }

    const parsedValue = Number(normalizedValue);
    return Number.isFinite(parsedValue) ? parsedValue : null;
  }

  return null;
};

const extractTotalBalance = (payload: unknown): number | null => {
  const directValue = toFiniteNumber(payload);

  if (directValue !== null) {
    return directValue;
  }

  if (!payload || typeof payload !== "object") {
    return null;
  }

  const record = payload as Record<string, unknown>;

  for (const key of ["totalBalance", "TotalBalance", "balance", "Balance"]) {
    const candidate = toFiniteNumber(record[key]);

    if (candidate !== null) {
      return candidate;
    }
  }

  return null;
};

const normalizeTextValue = (value: unknown): string => {
  return String(value ?? "").trim();
};

const normalizeDigitsValue = (value: unknown): string => {
  return normalizeTextValue(value).replace(/\D/g, "");
};

const normalizeDateValue = (value: unknown): string => {
  const textValue = normalizeTextValue(value);
  const date = textValue ? new Date(textValue) : new Date();

  return Number.isNaN(date.getTime())
    ? new Date().toISOString()
    : date.toISOString();
};

const normalizeAccountInformationForSave = (
  account: AccountInformationsData,
  id = account.id,
): AccountInformationsData => {
  return {
    id,
    name: normalizeTextValue(account.name),
    bankName: normalizeTextValue(account.bankName),
    bic: normalizeDigitsValue(account.bic),
    correspondentAccount: normalizeDigitsValue(account.correspondentAccount),
    accountNumber: normalizeDigitsValue(account.accountNumber),
    remainder: toFiniteNumber(account.remainder) ?? 0,
    balanceDate: normalizeDateValue(account.balanceDate),
    isDeleted: Boolean(account.isDeleted),
    balanceFromDdsReportChangedAt:
      toFiniteNumber(account.balanceFromDdsReportChangedAt) ?? 0,
    lastBalanceChangedAt: normalizeTextValue(account.lastBalanceChangedAt),
  };
};

export const fetchAccountsInformationData = async (
  options?: { silent?: boolean },
) => {
  try {
    const res = await fetch("/api/accountsInformation", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные счетов");
    }

    const data = await res.json();

    if (!Array.isArray(data)) {
      return [];
    }

    return data.map(normalizeAccountInformation);
  } catch (error) {
    if (!options?.silent) {
      toast.error("Не удалось получить данные");
      console.error("fetchAccountBalances error: ", error);
    }

    throw error;
  }
};

export const fetchCurrentAccountsBalance = async (
  options?: { silent?: boolean },
) => {
  try {
    const res = await fetch("/api/accountsInformation/current");
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const errorMessage =
        data &&
        typeof data === "object" &&
        "error" in data &&
        typeof data.error === "string"
          ? data.error
          : "Ошибка получения баланса";

      throw new Error(errorMessage);
    }

    const totalBalance = extractTotalBalance(data);

    if (totalBalance === null) {
      throw new Error("Некорректный формат баланса");
    }

    return totalBalance;
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Не удалось получить текущий баланс";

    if (!options?.silent) {
      console.error("fetchCurrentAccountsBalance:", error);
      toast.error(message);
    }

    throw error;
  }
};

export const sendAccountsInformationData = async (
  AccountBalancesData: AccountInformationsData[],
) => {
  let result = "success";

  try {
    const filteredDataForPostRequest = AccountBalancesData.filter(
      (element: AccountInformationsData) =>
        element.id.split("-")[0] === "TEMP_ID",
    );
    const dataForPostRequest = filteredDataForPostRequest.map(
      (account: AccountInformationsData) => {
        const id = Guid.create().toString();

        return normalizeAccountInformationForSave(account, id);
      },
    );
    const dataForPutRequest = AccountBalancesData.filter(
      (element) => element.id.split("-")[0] !== "TEMP_ID",
    ).map((account) => normalizeAccountInformationForSave(account));

    if (dataForPutRequest.length) {
      try {
        const resPut = await fetch("/api/accountsInformation", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dataForPutRequest),
        });

        if (!resPut.ok) {
          console.error("PUT request failed with status:", resPut.status);
          result = "error";
          throw new Error("Не удалось обновить существующие записи.");
        }
      } catch (putError) {
        console.error("PUT request error:", putError);
        throw putError;
      }
    }

    if (dataForPostRequest.length) {
      try {
        const resPost = await fetch("/api/accountsInformation", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dataForPostRequest),
        });

        if (!resPost.ok) {
          console.error("POST request failed with status:", resPost.status);
          result = "error";
          throw new Error("Не удалось создать новые записи.");
        }
      } catch (postError) {
        console.error("POST request error:", postError);
        throw postError;
      }
    }

    toast.success("Данные успешно сохранены!");
  } catch (error) {
    console.error("sendAccountBalances: ", error);
    result = "error";
    toast.error("Не удалось сохранить изменения.");
    throw error;
  } finally {
    return result;
  }
};
