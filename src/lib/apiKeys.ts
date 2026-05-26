import { ApiKeysDataWb } from "@/types/types";
import { toast } from "sonner";

type WildberriesApiKeyPayload = Partial<ApiKeysDataWb> & {
  id?: string | number;
  wildberriesToken?: string;
};

function normalizeWildberriesKey(data: WildberriesApiKeyPayload): ApiKeysDataWb {
  return {
    ...data,
    id: String(data.id ?? ""),
    name: data.name ?? "",
    token:
      typeof data.token === "string"
        ? data.token
        : typeof data.wildberriesToken === "string"
          ? data.wildberriesToken
          : "",
    expiryDate: data.expiryDate ?? null,
    isDeleted: data.isDeleted ?? false,
    tokenCategories: data.tokenCategories ?? [],
    isTokenActive: Boolean(data.isTokenActive),
    tokenStatus: data.tokenStatus ?? "",
    testContourStatus: data.testContourStatus ?? "",
  };
}

export const fetchApiKeysData = async (): Promise<ApiKeysDataWb[]> => {
  try {
    const res = await fetch("/api/apiKeys", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (res.status === 204 || res.status === 404) {
      toast.info("API-ключи Wildberries ещё не добавлены");
      return [];
    }

    if (!res.ok) {
      toast.error("Сервис Wildberries временно недоступен");
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();

    return data ? [normalizeWildberriesKey(data)] : [];
  } catch (error) {
    toast.error("Не удалось связаться с сервером");
    console.error("fetchApiKeysData error:", error);
    return [];
  }
};

export const sendApiKeysData = async (
  apiKeysData: ApiKeysDataWb[],
): Promise<ApiKeysDataWb | "success" | "error"> => {
  const result = "success";

  try {
    const newKey = apiKeysData.find((key) =>
      String(key.id).startsWith("TEMP_ID"),
    );
    const existingKey = apiKeysData.find(
      (key) => !String(key.id).startsWith("TEMP_ID"),
    );
    let savedKey: ApiKeysDataWb | null = null;

    if (existingKey) {
      const resPut = await fetch("/api/apiKeys", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: existingKey.name,
          token: existingKey.token,
          isDeleted: existingKey.isDeleted,
        }),
      });

      if (!resPut.ok) {
        let message = "Ошибка при обновлении ключа WB";
        try {
          const err = await resPut.json();
          message = err?.error ?? message;
        } catch {}
        toast.error(message);
        throw new Error(message);
      }

      savedKey = normalizeWildberriesKey(await resPut.json());
    }

    if (newKey) {
      const resPost = await fetch("/api/apiKeys", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: newKey.name,
          token: newKey.token,
        }),
      });

      if (!resPost.ok) {
        let message = "Ошибка при создании ключа WB";
        try {
          const err = await resPost.json();
          message = err?.error ?? message;
        } catch {}
        toast.error(message);
        throw new Error(message);
      }

      savedKey = normalizeWildberriesKey(await resPost.json());
    }

    toast.success("Данные успешно сохранены!");
    return savedKey ?? result;
  } catch (error) {
    toast.error(
      (error as Error)?.message ||
        "Не удалось сохранить ключи Wildberries",
    );
    console.error("sendApiKeysData error:", error);
    return "error";
  }
};
