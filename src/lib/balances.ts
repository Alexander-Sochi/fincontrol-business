import { AccountInformationsData } from "@/types/types";
import { toast } from "sonner";
import { Guid } from "guid-typescript";

export const fetchAccountsInformationData = async () => {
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
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные");
    console.error("fetchAccountBalances error: ", error);
    throw error;
  }
};

export const fetchCurrentAccountsBalance = async () => {
  try {
    const res = await fetch("/api/accountsInformation/current");

    const data = await res.json();

    if (!res.ok) {
      console.error("Balance API error:", data);
      throw new Error(data?.error || "Ошибка получения баланса");
    }

    return data.totalBalance;
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "�� ������� �������� ������� ������";

    console.error("fetchCurrentAccountsBalance:", error);
    toast.error(message);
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
      ({
        name,
        bankName,
        bic,
        correspondentAccount,
        accountNumber,
        remainder,
        balanceDate,
        isDeleted,
      }: AccountInformationsData) => {
        const id = Guid.create().toString();
        return {
          id,
          name,
          bankName,
          bic,
          correspondentAccount,
          accountNumber,
          remainder,
          balanceDate,
          isDeleted,
        };
      },
    );
    const dataForPutRequest = AccountBalancesData.filter(
      (element) => element.id.split("-")[0] !== "TEMP_ID",
    );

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
