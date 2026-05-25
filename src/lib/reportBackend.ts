import "server-only";

const DEFAULT_REPORT_BACKEND_BASE_URL = "https://core.fintandem.ru";

export function getReportBackendBaseUrl() {
  const value =
    process.env.REPORTS_URL_BACK?.trim() || DEFAULT_REPORT_BACKEND_BASE_URL;

  return value.endsWith("/") ? value.slice(0, -1) : value;
}
