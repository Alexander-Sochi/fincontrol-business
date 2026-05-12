import type { TreeItemData } from "@/types/types";

export const UNALLOCATED_INCOMING_CODE = "unallocated_incoming";
export const UNALLOCATED_OUTCOMING_CODE = "unallocated_outcoming";
export const UNALLOCATED_GROUP_CODE = "unallocated_group";

export const UNALLOCATED_SYSTEM_CODES = [
  UNALLOCATED_INCOMING_CODE,
  UNALLOCATED_OUTCOMING_CODE,
] as const;

const UNALLOCATED_LABELS: Record<string, string> = {
  [UNALLOCATED_GROUP_CODE]: "Неразнесенные операции",
  [UNALLOCATED_INCOMING_CODE]: "Неразнесенные поступления",
  [UNALLOCATED_OUTCOMING_CODE]: "Неразнесенные списания",
};

type DdsSystemFields = Pick<TreeItemData, "isSystem" | "systemCode" | "name">;

export const isSystemDdsItem = (
  item: Pick<TreeItemData, "isSystem"> | null | undefined,
) => item?.isSystem === true;

export const isUnallocatedDdsItem = (
  item: Pick<TreeItemData, "systemCode"> | null | undefined,
) =>
  item?.systemCode === UNALLOCATED_INCOMING_CODE ||
  item?.systemCode === UNALLOCATED_OUTCOMING_CODE;

export const getDdsDirectoryDisplayName = (
  item: DdsSystemFields | null | undefined,
) => {
  if (!item) {
    return "";
  }

  return item.systemCode ? (UNALLOCATED_LABELS[item.systemCode] ?? item.name) : item.name;
};

export const getDdsSelectLabel = (
  item: DdsSystemFields | null | undefined,
) => {
  const name = getDdsDirectoryDisplayName(item);

  if (!name) {
    return "";
  }

  return item?.isSystem ? `${name} (системная)` : name;
};

export const isSelectableDdsDirectory = (
  item: Pick<TreeItemData, "isSystem" | "isDeleted" | "isGroup">,
) => !item.isSystem && !item.isDeleted && !item.isGroup;

type DdsDirectoryApiItem = Partial<TreeItemData> & {
  id: string;
  name: string;
  children?: DdsDirectoryApiItem[] | null;
};

export const normalizeDdsDirectoryTree = (
  items: DdsDirectoryApiItem[] | null | undefined,
): TreeItemData[] =>
  (Array.isArray(items) ? items : []).map((item) => ({
    id: item.id,
    name: item.name,
    activityType: item.activityType,
    typeOfPayment: item.typeOfPayment,
    incomeStatementSection: item.incomeStatementSection,
    isSystem: item.isSystem === true,
    systemCode:
      typeof item.systemCode === "string" ? item.systemCode : undefined,
    isGroup: item.isGroup === true,
    description: item.description,
    isDeleted: item.isDeleted === true,
    parentId: item.parentId,
    children: normalizeDdsDirectoryTree(item.children),
  }));
