export type ConditionField = "payment_purpose";
export type ConditionOperator = "contains" | "not_contains";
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
}

export interface AutomationRuleDdsTreeItem {
  id: string;
  name: string;
  isGroup: boolean;
  isDeleted: boolean;
  parentId?: string;
  children: AutomationRuleDdsTreeItem[];
}

export interface AutomationRuleConstructorData {
  fields: Array<{ value: ConditionField; label?: string }> | string[];
  operators: Array<{ value: ConditionOperator; label?: string }> | string[];
  actions: Array<{ value: ActionType; label?: string }> | string[];
  ddsDirectories: AutomationRuleConstructorDirectory[];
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
      getErrorMessage(
        payload,
        "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0432\u044b\u043f\u043e\u043b\u043d\u0438\u0442\u044c \u0437\u0430\u043f\u0440\u043e\u0441 automation-rules.",
      ),
    );
  }

  if (typeof payload === "string") {
    throw new Error(
      "\u0421\u0435\u0440\u0432\u0435\u0440 \u0432\u0435\u0440\u043d\u0443\u043b \u043d\u0435\u043e\u0436\u0438\u0434\u0430\u043d\u043d\u044b\u0439 \u043e\u0442\u0432\u0435\u0442. \u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 API automation-rules.",
    );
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
