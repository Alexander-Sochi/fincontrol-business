import { ApiKeysDataOzon } from "@/types/types";
import { toast } from "sonner";

export async function fetchApiKeysOzonData(): Promise<ApiKeysDataOzon[]> {
  const res = await fetch("/api/apiKeysOzon", {
    cache: "no-store",
  });

  if (res.status === 204 || res.status === 404) {
    toast.info("API-ключи Ozon ещё не добавлены");
    return [];
  }

  if (!res.ok) {
    toast.error("Сервис Ozon временно недоступен");
    throw new Error("Ошибка загрузки API-ключей Ozon");
  }

  const data = await res.json();

  // ✅ ВАЖНО
  if (Array.isArray(data)) return data;

  // 🔥 ЕСЛИ БЭК ВЕРНУЛ ОДИН ОБЪЕКТ
  if (data && typeof data === "object") {
    return [data];
  }

  return [];
}



export const sendApiKeysOzonData = async (
  data: ApiKeysDataOzon[]
): Promise<ApiKeysDataOzon | null> => {
  const item = data[0];
  if (!item) return null;

  const isCreate = item.id.startsWith("TEMP_ID");
  const method = isCreate ? "POST" : "PUT";

  try {
    const res = await fetch("/api/apiKeysOzon", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // 🔥 ID ОБЯЗАТЕЛЕН ДЛЯ PUT
        ...(isCreate ? {} : { id: item.id }),

        name: item.name,
        key: item.key,
        clientId: item.clientId,
        isDeleted: item.isDeleted ?? false,
      }),
    });

    if (res.status === 204) {
      toast.success("Ключ Ozon успешно сохранён");
      return null;
    }

    if (!res.ok) {
      let message = "Ошибка сохранения ключа";

      try {
        const err = await res.json();
        message = err?.error ?? message;
      } catch {}

      toast.error(message);
      throw new Error(message);
    }

    const responseData = await res.json();

    toast.success(
      isCreate
        ? "Ключ Ozon успешно создан"
        : "Ключ Ozon успешно обновлён"
    );

    // ✅ нормализация ответа
    if (Array.isArray(responseData)) return responseData[0] ?? null;
    if (responseData && typeof responseData === "object")
      return responseData;

    return null;
  } catch (error) {
    toast.error("Не удалось сохранить ключ Ozon");
    console.error("sendApiKeysOzonData error:", error);
    return null;
  }
};


