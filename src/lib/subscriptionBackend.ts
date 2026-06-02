type SubscriptionBackendRequest = {
  body?: BodyInit | null;
  cache?: RequestCache;
  headers: HeadersInit;
  method: "GET" | "POST";
  pathCandidates: string[];
};

type SubscriptionBackendAttempt = {
  payloadSummary: string | null;
  status: number;
  url: string;
};

type SubscriptionBackendResult = {
  attempts: SubscriptionBackendAttempt[];
  payload: unknown;
  response: Response;
  resolvedUrl: string;
};

const RETRIABLE_STATUSES = new Set([404, 405]);

const normalizeBackendPath = (path: string) => {
  const trimmedPath = path.trim();

  if (!trimmedPath) {
    return null;
  }

  return trimmedPath.startsWith("/") ? trimmedPath : `/${trimmedPath}`;
};

const uniquePaths = (paths: Array<string | undefined>) => {
  const normalizedPaths = paths
    .map((path) => (path ? normalizeBackendPath(path) : null))
    .filter((path): path is string => Boolean(path));

  return [...new Set(normalizedPaths)];
};

const isHtmlLike = (value: string) => {
  const trimmedValue = value.trim().toLowerCase();

  return (
    trimmedValue.startsWith("<!doctype html") ||
    trimmedValue.startsWith("<html") ||
    trimmedValue.includes("<head") ||
    trimmedValue.includes("<body")
  );
};

const readResponsePayload = async (response: Response): Promise<unknown> => {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text || null;
};

const summarizePayloadForLog = (payload: unknown) => {
  if (payload === null || payload === undefined) {
    return null;
  }

  if (typeof payload === "string") {
    if (!payload.trim()) {
      return null;
    }

    if (isHtmlLike(payload)) {
      return "[html omitted]";
    }

    return payload.length > 280 ? `${payload.slice(0, 277)}...` : payload;
  }

  if (typeof payload === "object") {
    try {
      const serializedPayload = JSON.stringify(payload);

      if (!serializedPayload) {
        return null;
      }

      return serializedPayload.length > 280
        ? `${serializedPayload.slice(0, 277)}...`
        : serializedPayload;
    } catch {
      return "[payload serialization failed]";
    }
  }

  return String(payload);
};

const buildBackendUrl = (baseUrl: string, path: string) =>
  `${baseUrl.replace(/\/+$/, "")}${path}`;

const createBackendConfigurationError = () =>
  new Error("Сервис оплаты временно недоступен. Попробуйте позже.");

export const getSubscriptionPlansBackendPaths = () =>
  uniquePaths([
    process.env.SUBSCRIPTION_PLANS_BACKEND_PATH,
    "/api/subscription/plans",
    "/billing/subscription/plans",
    "/auth/api/subscription/plans",
    "/billing/Subscription/GetPlans",
    "/finapi/Subscription/GetPlans",
  ]);

export const getSubscriptionCheckoutBackendPaths = () =>
  uniquePaths([
    process.env.SUBSCRIPTION_CHECKOUT_BACKEND_PATH,
    "/api/subscription/checkout",
    "/billing/subscription/checkout",
    "/auth/api/subscription/checkout",
    "/billing/Subscription/Checkout",
    "/finapi/Subscription/Checkout",
  ]);

export const fetchSubscriptionBackend = async ({
  pathCandidates,
  ...request
}: SubscriptionBackendRequest): Promise<SubscriptionBackendResult> => {
  const backendBaseUrl = process.env.URL_BACK;

  if (!backendBaseUrl) {
    throw createBackendConfigurationError();
  }

  if (!pathCandidates.length) {
    throw new Error("Сервис оплаты временно недоступен. Попробуйте позже.");
  }

  const attempts: SubscriptionBackendAttempt[] = [];
  let lastResult: SubscriptionBackendResult | null = null;

  for (const pathCandidate of pathCandidates) {
    const requestUrl = buildBackendUrl(backendBaseUrl, pathCandidate);
    const response = await fetch(requestUrl, request);
    const payload = await readResponsePayload(response);

    attempts.push({
      payloadSummary: summarizePayloadForLog(payload),
      status: response.status,
      url: requestUrl,
    });

    lastResult = {
      attempts: [...attempts],
      payload,
      response,
      resolvedUrl: requestUrl,
    };

    if (response.ok || !RETRIABLE_STATUSES.has(response.status)) {
      return lastResult;
    }
  }

  if (!lastResult) {
    throw new Error("Не удалось обратиться к сервису оплаты.");
  }

  return lastResult;
};
