import { TaxRateData } from "@/types/types";
import { toast } from "sonner";

export const fetchTaxRateData = async () => {
  try {
    const res = await fetch("/api/taxRate", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные налоговых ставок");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные");
    console.error("fetchTaxRateData error: ", error);
    throw error;
  }
};

export const sendTaxRateData = async (taxRateData: TaxRateData[]) => {
  let result = "success";

  try {
    const isTempId = (id: string | number): boolean =>
      typeof id === "string" && id.startsWith("TEMP_ID");

    // POST: только новые записи (temp id) — БЕЗ id, НО с periodStart/periodEnd
    const dataForPostRequest = taxRateData
      .filter((element) => isTempId(element.id))
      .map(({ name, value, isDeleted, periodStart, periodEnd }) => ({
        name,
        value,
        isDeleted,
        periodStart: periodStart || "",
        periodEnd: periodEnd || "",
      }));

    // PUT: все существующие записи — должны включать id и period поля
    const dataForPutRequest = taxRateData
      .filter((element) => !isTempId(element.id))
      .map((el) => ({
        // если id приходит как строка, но числовая — приводим к number
        id:
          typeof el.id === "string" && !isNaN(Number(el.id))
            ? Number(el.id)
            : el.id,
        name: el.name,
        value: el.value,
        isDeleted: el.isDeleted,
        periodStart: el.periodStart || "",
        periodEnd: el.periodEnd || "",
      }));

    if (dataForPutRequest.length) {
      const resPut = await fetch("/api/taxRate", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataForPutRequest),
      });

      if (!resPut.ok) {
        throw new Error("Не удалось обновить существующие записи.");
      }
    }

    if (dataForPostRequest.length) {
      const resPost = await fetch("/api/taxRate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataForPostRequest),
      });

      if (!resPost.ok) {
        throw new Error("Не удалось создать новые записи.");
      }
    }

    toast.success("Данные успешно сохранены!");
  } catch (error) {
    console.error("sendTaxRateData:", error);
    toast.error("Не удалось сохранить изменения.");
    result = "error";
    throw error;
  } finally {
    return result;
  }
};