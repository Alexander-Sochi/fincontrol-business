import { toast } from "sonner";
import { TreeItemData } from "@/types/types";
import { Guid } from "guid-typescript";
import { normalizeDdsDirectoryTree } from "@/lib/ddsDirectorySystem";

const getResponseErrorMessage = async (res: Response, fallback: string) => {
  const payload = await res.json().catch(() => null);

  if (payload && typeof payload === "object") {
    if ("error" in payload && typeof payload.error === "string") {
      return payload.error;
    }

    if ("message" in payload && typeof payload.message === "string") {
      return payload.message;
    }
  }

  return `${fallback} (${res.status})`;
};

export const fetchDDSDirectory = async () => {
  try {
    const res = await fetch("/api/DDSDirectory", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(
        await getResponseErrorMessage(res, "Не удалось получить данные"),
      );
    }

    const data = await res.json();
    return normalizeDdsDirectoryTree(data);
  } catch (error) {
    toast.error("Не удалось получить данные ДДС", {
      description:
        error instanceof Error && error.message
          ? error.message
          : undefined,
    });
    console.error("fetchDDS error: ", error);
    throw error;
  }
};

type RuntimeTreeItemData = TreeItemData & {
  canHaveChildren?: unknown;
  disableSorting?: unknown;
  collapsed?: unknown;
};

const prepareTreeForSave = (items: TreeItemData[]): TreeItemData[] => {
  return items.map((item) => {
    const payload = { ...(item as RuntimeTreeItemData) };
    const children = payload.children ?? [];

    delete payload.canHaveChildren;
    delete payload.disableSorting;
    delete payload.collapsed;

    return {
      ...payload,
      isSystem: payload.isSystem ?? false,
      id: payload.id.startsWith("TEMP_ID")
        ? Guid.create().toString()
        : payload.id,
      children: children.length > 0 ? prepareTreeForSave(children) : [],
    };
  });
};

export const saveDDSDirectory = async (data: TreeItemData[], isInitialData: boolean = false) => {
  let result = "success";
  try {
    const dataWithGuids = prepareTreeForSave(data);

    if (isInitialData || data.every(item => item.id.startsWith('TEMP_ID'))) {
      const postRes = await fetch("/api/DDSDirectory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataWithGuids),
      });

      if (!postRes.ok) {
        result = "error";
        throw new Error("Не удалось сохранить данные");
      }
    } else {
      const putRes = await fetch("/api/DDSDirectory", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataWithGuids),
      });

      if (!putRes.ok) {
        result = "error";
        throw new Error("Не удалось сохранить данные");
      }
    }
  
    toast.success("Данные успешно сохранены!");
  } catch (error) {
    console.error("saveDDS error: ", error);
    result = "error";
    toast.error("Не удалось сохранить данные ДДС");
    throw error;
  } finally {
    return result;
  }
};

// function setChanged(arg0: boolean) {
//   throw new Error("Function not implemented.");
// }
