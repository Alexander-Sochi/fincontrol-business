import { CostPriceItemModifyState } from "@/types/types";
import { toast } from "sonner";

const preparePutPayload = (item: CostPriceItemModifyState) => {
  const costPriceAmount = Number(item.costPriceAmount);
  return {
    guid: item.guid,
    costPriceAmount: isNaN(costPriceAmount) ? 0 : costPriceAmount,
    isDeleted: item.isDeleted ?? false,
  };
};

export const deleteCostPriceItems = async (guids: string[]) => {
  try {
    const res = await fetch("/api/costPrice", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(guids),
    });

    if (!res.ok) {
      throw new Error(`Ошибка удаления. Код: ${res.status}`);
    }

    return "success";
  } catch (error) {
    toast.error("Не удалось удалить записи.");
    console.error("deleteCostPriceItems error:", error);
    throw error;
  }
};

export const fetchCostPriceData = async () => {
  try {
    const res = await fetch("/api/costPrice", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      throw new Error("Не удалось получить данные себестоимости.");
    }
    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные себестоимости.");
    console.error("fetchCostPriceData error:", error);
    throw error;
  }
};

export const fetchCostPriceDataWithDate = async (dateFrom: string, dateTo: string) => {
  try {
    const formattedDateFrom = new Date(dateFrom).toISOString().slice(0, 10);
    const formattedDateTo = new Date(dateTo).toISOString().slice(0, 10);

    const res = await fetch(`/api/costPrice/GetDate/${formattedDateFrom}/${formattedDateTo}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      throw new Error("Не удалось получить данные себестоимости.");
    }
    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные себестоимости.");
    console.error("fetchCostPriceDataWithDate error:", error);
    throw error;
  }
};

export const sendCostPriceData = async (costPriceData: Array<CostPriceItemModifyState>) => {
  try {
    const payload = costPriceData.map(preparePutPayload);

    const res = await fetch("/api/costPrice", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Ошибка сохранения. Код: ${res.status}`);
    }

    return "success";
  } catch (error) {
    toast.error("Не удалось сохранить изменения.");
    console.error("sendCostPriceData error:", error);
    throw error;
  }
};

export async function importWbExcel(file: File): Promise<void> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/costPrice/ImportExcel", {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || "Ошибка импорта Excel");
  }
}