import type {
  ApiKeyAccessCheckResponse,
  ApiKeyInfoResponse,
} from "@/types/types";

export type OzonApiKeyInfoResult =
  | {
      status: "found";
      data: ApiKeyInfoResponse;
    }
  | {
      status: "missing";
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function getNullableString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function getNullableBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

function getNullableNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function normalizeAccessCheck(
  value: unknown,
): ApiKeyAccessCheckResponse | null {
  if (!isRecord(value)) {
    return null;
  }

  return {
    section: getString(value.section),
    endpoint: getString(value.endpoint),
    isAvailable:
      typeof value.isAvailable === "boolean" ? value.isAvailable : false,
    statusCode: getNullableNumber(value.statusCode),
    message: getString(value.message),
  };
}

function normalizeApiKeyInfoResponse(payload: unknown): ApiKeyInfoResponse {
  if (!isRecord(payload)) {
    throw new Error("Backend вернул некорректный ответ проверки Ozon");
  }

  return {
    companyId: getString(payload.companyId),
    clientId: getString(payload.clientId),
    name: getNullableString(payload.name),
    keyMask: getString(payload.keyMask),
    isDeleted: getNullableBoolean(payload.isDeleted),
    createdDate: getNullableString(payload.createdDate),
    checkedAt: getString(payload.checkedAt),
    isActive: typeof payload.isActive === "boolean" ? payload.isActive : false,
    availableSections: normalizeStringArray(payload.availableSections),
    accessChecks: Array.isArray(payload.accessChecks)
      ? payload.accessChecks
          .map(normalizeAccessCheck)
          .filter((item): item is ApiKeyAccessCheckResponse => item !== null)
      : [],
  };
}

async function readClientErrorMessage(response: Response, fallback: string) {
  try {
    const payload = await response.json();

    if (isRecord(payload)) {
      const error = getString(payload.error);
      const message = getString(payload.message);

      return error || message || fallback;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

export async function fetchOzonApiKeyInfo(): Promise<OzonApiKeyInfoResult> {
  const response = await fetch("/api/apiKeysOzon/info", {
    cache: "no-store",
  });

  if (response.status === 204 || response.status === 404) {
    return { status: "missing" };
  }

  if (!response.ok) {
    throw new Error(
      await readClientErrorMessage(
        response,
        "Не удалось проверить доступ Ozon",
      ),
    );
  }

  return {
    status: "found",
    data: normalizeApiKeyInfoResponse(await response.json()),
  };
}
