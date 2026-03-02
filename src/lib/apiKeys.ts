import { ApiKeysDataWb } from "@/types/types";
import { toast } from "sonner";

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

    return data ? [{ ...data, id: String(data.id) }] : [];
  }  catch (error) {
    toast.error("Не удалось связаться с сервером");
    console.error("fetchApiKeysData error:", error);
    return [];
  }
};

export const sendApiKeysData = async (apiKeysData: ApiKeysDataWb[]) => {
   const result = "success";

  try {
    const newKey = apiKeysData.find(key => String(key.id).startsWith("TEMP_ID"));
    const existingKey = apiKeysData.find(key => !String(key.id).startsWith("TEMP_ID"));

    if (existingKey) {
      const putBody = {
        name: existingKey.name,
        token: existingKey.token,
        isDeleted: existingKey.isDeleted
      };

      const resPut = await fetch("/api/apiKeys", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(putBody)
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
    }

    if (newKey) {
      const postBody = {
        name: newKey.name,
        token: newKey.token
      };

      const resPost = await fetch("/api/apiKeys", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(postBody)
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
    }

    toast.success("Данные успешно сохранены!");
  } catch (error) {
    toast.error(
      (error as Error)?.message || "Не удалось сохранить ключи Wildberries"
    );
    console.error("sendApiKeysData error:", error);
    return "error";
  }

  return result;
};
