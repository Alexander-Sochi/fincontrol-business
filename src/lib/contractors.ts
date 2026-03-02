import { ContractorData, ContractorDataModifyState } from "@/types/types";
import { toast } from "sonner";
import { Guid } from "guid-typescript";

export async function fetchContractorsData(): Promise<ContractorData[] | null> {
  try {
    const response = await fetch("/api/contractors", {
      method: "GET",
    });

    if (!response.ok) {
      throw new Error("Failed to fetch contractors data");
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching contractors data:", error);
    toast.error("Не удалось получить данные контрагентов");
    return null;
  }
}

export async function sendContractorsData(data: ContractorDataModifyState[]): Promise<boolean> {
  try {
    const dataForPut = data.filter((item) => !item.id.startsWith('TEMP_ID'));
    const dataForPost = data
        .filter(item => item.id.startsWith('TEMP_ID'))
        .map((item) => ({ ...item, id: Guid.create().toString() }));

    if (dataForPost.length > 0) {
      const response = await fetch("/api/contractors", {
        method: "POST",
        body: JSON.stringify(dataForPost),
      });

      if (!response.ok) {
        throw new Error("Failed to create contractors");
      }
      
      toast.success("Контрагенты успешно созданы!");
    }
    
    if (dataForPut.length > 0) {
      const response = await fetch("/api/contractors", {
        method: "PUT",
        body: JSON.stringify(dataForPut),
      });

      if (!response.ok) {
        throw new Error("Failed to update contractors");
      }
      
      toast.success("Данные контрагентов успешно обновлены!");
    }

    return true;
  } catch (error) {
    console.error("Error sending contractors data:", error);
    toast.error("Не удалось сохранить изменения контрагентов");
    return false;
  }
} 