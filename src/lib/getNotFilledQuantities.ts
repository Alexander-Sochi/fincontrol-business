import { toast } from "sonner";


export const fetchNotFilledQuantities = async () => {
  try {
    const res = await fetch("/api/costPrice/GetQuantitiesNotFilled", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error('Не удалось получить данные о незаполненных полях в таблице "Себестоимость"');
    }

    const data = await res.json();
    return data || 0;
  } catch (error) {
    toast.error('Не удалось получить данные о незаполненных полях в таблице "Себестоимость"');
    console.error("fetchNotFilledQuantities error: ", error);
    throw error;
  }
};