import "server-only";

const DEFAULT_FINANCIAL_API_BASE_URL = "https://core.fintandem.ru/finapi";

export function getFinancialApiBaseUrl() {
  const rawBaseUrl =
    process.env.FIN_API_BASE_URL?.trim() ||
    process.env.URL_BACK?.trim() ||
    DEFAULT_FINANCIAL_API_BASE_URL;

  const baseUrl = rawBaseUrl.replace(/\/+$/, "");

  return baseUrl.toLowerCase().endsWith("/finapi")
    ? baseUrl
    : `${baseUrl}/finapi`;
}

export function buildFinancialApiUrl(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${getFinancialApiBaseUrl()}${normalizedPath}`;
}
