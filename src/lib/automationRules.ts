export type ConditionField =
  | "payment_purpose"
  | "contractor_id"
  | "payment_amount";

export type ConditionOperator =
  | "contains"
  | "not_contains"
  | "equals"
  | "not_equals"
  | "greater_than"
  | "greater_than_or_equal"
  | "less_than"
  | "less_than_or_equal";

export type ActionType = "assign_dds_directory";

export interface AutomationRule {
  id: string;
  companyId: string;
  conditionField: ConditionField;
  conditionOperator: ConditionOperator;
  conditionValue: string;
  actionType: ActionType;
  actionValue: string;
  priority: number;
  isEnabled: boolean;
  applyToExisting: boolean;
  overwriteExistingValue: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationRuleDraftDto {
  conditionField: ConditionField;
  conditionOperator: ConditionOperator;
  conditionValue: string;
  actionType: ActionType;
  actionValue: string;
  priority: number;
  isEnabled: boolean;
  applyToExisting: boolean;
  overwriteExistingValue: boolean;
}

export interface AutomationRulePreviewItem {
  id: string;
  paymentDate: string;
  paymentAmount: number;
  whatPayingFor: string;
  contractorId?: string | null;
  contractorsId?: string | null;
  currentDdsDirectoryId: string | null;
  newDdsDirectoryId: string | null;
}

export interface AutomationRulePreviewResponse {
  total: number;
  items: AutomationRulePreviewItem[];
}

export interface AutomationRuleMutationResponse {
  id: string;
  appliedToExisting: boolean;
  updatedExistingCount: number;
}

export interface AutomationRuleDeleteResponse {
  id: string;
}

export interface AutomationRuleConstructorDirectory {
  id: string;
  name: string;
  group?: string;
  isSystem?: boolean;
  systemCode?: string;
}

export interface AutomationRuleConstructorContractor {
  id: string;
  name: string;
  inn?: string | null;
}

export interface AutomationRuleDdsTreeItem {
  id: string;
  name: string;
  isGroup: boolean;
  isSystem?: boolean;
  systemCode?: string;
  isDeleted: boolean;
  parentId?: string;
  children: AutomationRuleDdsTreeItem[];
}

export interface AutomationRuleConstructorData {
  fields: Array<{ value: ConditionField; label?: string }> | string[];
  operators: Array<{ value: ConditionOperator; label?: string }> | string[];
  actions: Array<{ value: ActionType; label?: string }> | string[];
  ddsDirectories: AutomationRuleConstructorDirectory[];
  contractors: AutomationRuleConstructorContractor[];
}

const getErrorMessage = (payload: unknown, fallback: string) => {
  if (payload && typeof payload === "object") {
    if ("error" in payload && typeof payload.error === "string") {
      return payload.error;
    }

    if ("message" in payload && typeof payload.message === "string") {
      return payload.message;
    }
  }

  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }

  return fallback;
};

const requestJson = async <T>(url: string, init: RequestInit): Promise<T> => {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    throw new Error(
      getErrorMessage(payload, "Не удалось выполнить действие."),
    );
  }

  if (typeof payload === "string") {
    throw new Error("Не удалось обработать ответ.");
  }

  return payload as T;
};

export const fetchAutomationRules = () =>
  requestJson<AutomationRule[]>("/api/automation-rules/get", {
    method: "GET",
    cache: "no-store",
  });

export const fetchAutomationRuleConstructorData = () =>
  requestJson<AutomationRuleConstructorData>(
    "/api/automation-rules/constructor-data",
    {
      method: "GET",
      cache: "no-store",
    },
  );

export const fetchAutomationRuleDdsDirectoryTree = () =>
  requestJson<AutomationRuleDdsTreeItem[]>("/api/DDSDirectory", {
    method: "GET",
    cache: "no-store",
  });

export const previewAutomationRule = (payload: AutomationRuleDraftDto) =>
  requestJson<AutomationRulePreviewResponse>("/api/automation-rules/preview", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const createAutomationRule = (payload: AutomationRuleDraftDto) =>
  requestJson<AutomationRuleMutationResponse>("/api/automation-rules/create", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateAutomationRule = (
  id: string,
  payload: AutomationRuleDraftDto,
) =>
  requestJson<AutomationRuleMutationResponse>(
    `/api/automation-rules/update/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );

export const deleteAutomationRule = (id: string) =>
  requestJson<AutomationRuleDeleteResponse>(
    `/api/automation-rules/delete/${id}`,
    {
      method: "DELETE",
    },
  );
