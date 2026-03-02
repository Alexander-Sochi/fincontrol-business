import { DirectionItemData } from "@/types/types";
import { Guid } from "guid-typescript";

const replaceTempIds = (items: DirectionItemData[]): DirectionItemData[] => {
  return items.map(item => {
    const newItem = { ...item };
    if (newItem.id.startsWith('TEMP_ID')) {
      newItem.id = Guid.create().toString();
    }
    if (newItem.children.length > 0) {
      newItem.children = replaceTempIds(newItem.children);
    }
    return newItem;
  });
};

export async function fetchDirections(): Promise<DirectionItemData[] | null> {
  try {
    const res = await fetch("/api/directions", {
      method: "GET",
    });

    if (!res.ok) {
      throw new Error("Ошибка при получении данных");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Ошибка при получении данных направлений:", error);
    return null;
  }
}

export async function saveDirections(
  data: DirectionItemData[],
  isPost: boolean
): Promise<boolean> {
  try {
    const processedData = replaceTempIds(data);

    const res = await fetch("/api/directions", {
      method: isPost ? "POST" : "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(processedData),
    });

    if (!res.ok) {
      throw new Error("Ошибка при сохранении данных");
    }

    return true;
  } catch (error) {
    console.error("Ошибка при сохранении данных направлений:", error);
    return false;
  }
} 