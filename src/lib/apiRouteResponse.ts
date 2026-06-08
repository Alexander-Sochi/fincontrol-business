export type BackendPayload =
  | Record<string, unknown>
  | unknown[]
  | string
  | number
  | boolean
  | null;

const JSON_CONTENT_TYPES = ["application/json", "+json"];

const stripHtml = (value: string) =>
  value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const isProbablyJson = (value: string, contentType: string) => {
  const normalizedContentType = contentType.toLowerCase();

  return (
    JSON_CONTENT_TYPES.some((type) => normalizedContentType.includes(type)) ||
    value.startsWith("{") ||
    value.startsWith("[")
  );
};

export const readBackendPayload = async (
  response: Response,
): Promise<BackendPayload> => {
  const rawPayload = await response.text().catch(() => "");
  const payload = rawPayload.trim();

  if (!payload) {
    return null;
  }

  if (isProbablyJson(payload, response.headers.get("content-type") ?? "")) {
    try {
      return JSON.parse(payload) as BackendPayload;
    } catch {
      return stripHtml(payload);
    }
  }

  return stripHtml(payload);
};

export const getBackendErrorMessage = (
  payload: BackendPayload,
  fallback: string,
) => {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    for (const key of ["error", "message", "title", "detail"]) {
      const candidate = payload[key];

      if (typeof candidate === "string" && candidate.trim()) {
        return candidate.trim();
      }
    }
  }

  if (typeof payload === "string" && payload.trim()) {
    return payload.length > 240 ? `${payload.slice(0, 237)}...` : payload;
  }

  return fallback;
};

export const getBackendErrorStatus = (response: Response) =>
  response.status >= 400 && response.status < 600 ? response.status : 502;
