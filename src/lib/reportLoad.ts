export const MANUAL_REPORT_LOAD_STATUSES = [
  "Pending",
  "InProgress",
  "Completed",
  "CompletedWithErrors",
  "Failed",
] as const;

export type ManualReportLoadJobStatus =
  (typeof MANUAL_REPORT_LOAD_STATUSES)[number];

export type ManualReportLoadStartResponse = {
  jobId: string;
  companyId?: string | null;
  status: ManualReportLoadJobStatus;
  currentStageCode?: string | null;
  currentStageName?: string | null;
  currentStepCode?: string | null;
  currentStepName?: string | null;
  completedSteps?: number | null;
  totalSteps?: number | null;
  progressPercent?: number | null;
  dateFrom?: string | null;
  dateTo?: string | null;
  createdAt?: string | null;
};

export type ManualReportLoadStatusResponse = ManualReportLoadStartResponse & {
  startedAt?: string | null;
  finishedAt?: string | null;
  durationMs?: number | null;
  durationText?: string | null;
  totalLogs?: number | null;
  successLogs?: number | null;
  failedLogs?: number | string[] | string | null;
  message?: string | null;
  errorMessage?: string | null;
  isFinished?: boolean | null;
};

export type ManualReportLoadHistoryResponse = ManualReportLoadStatusResponse[];

export type ManualReportLoadJobState = {
  jobId: string;
  companyId: string | null;
  status: ManualReportLoadJobStatus;
  dateFrom: string | null;
  dateTo: string | null;
  createdAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
  durationText: string;
  currentStageCode: string | null;
  currentStageName: string;
  currentStepCode: string | null;
  currentStepName: string;
  completedSteps: number;
  totalSteps: number;
  progressPercent: number;
  totalLogs: number;
  successLogs: number;
  failedLogsCount: number;
  failedLogItems?: string[];
  message: string;
  errorMessage: string | null;
  isFinished: boolean;
};

const MANUAL_REPORT_LOAD_STATUS_SET = new Set<string>(
  MANUAL_REPORT_LOAD_STATUSES,
);

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const isReportLoadFinished = (status: ManualReportLoadJobStatus) =>
  status === "Completed" ||
  status === "CompletedWithErrors" ||
  status === "Failed";

export const isReportLoadActive = (status: ManualReportLoadJobStatus) =>
  status === "Pending" || status === "InProgress";

function readString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsedValue = Number(value.trim());
    return Number.isFinite(parsedValue) ? parsedValue : null;
  }

  return null;
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(Math.round(value), 100));
}

function toNonNegativeInteger(value: unknown, fallback = 0) {
  const parsedValue = readNumber(value);

  if (parsedValue === null) {
    return fallback;
  }

  return Math.max(0, Math.round(parsedValue));
}

function normalizeDateOnly(value: unknown) {
  const rawValue = readString(value);

  if (!rawValue) {
    return null;
  }

  if (DATE_ONLY_PATTERN.test(rawValue)) {
    return rawValue;
  }

  const isoPrefix = rawValue.match(/^(\d{4}-\d{2}-\d{2})/);

  if (isoPrefix?.[1]) {
    return isoPrefix[1];
  }

  const date = new Date(rawValue);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function formatDurationText(durationMs: number) {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (value: number) => value.toString().padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  return `${pad(minutes)}:${pad(seconds)}`;
}

function getDefaultStageName(status: ManualReportLoadJobStatus) {
  switch (status) {
    case "Pending":
      return "Подготовка задачи";
    case "InProgress":
      return "Загрузка отчётов";
    case "Completed":
      return "Загрузка завершена";
    case "CompletedWithErrors":
      return "Загрузка завершена с предупреждениями";
    case "Failed":
      return "Загрузка остановлена";
    default:
      return "Подготовка";
  }
}

function getDefaultStepName(status: ManualReportLoadJobStatus) {
  switch (status) {
    case "Pending":
      return "Ожидание запуска";
    case "InProgress":
      return "Обработка данных";
    case "Completed":
      return "Данные готовы";
    case "CompletedWithErrors":
      return "Часть данных требует внимания";
    case "Failed":
      return "Выполнение остановлено";
    default:
      return "Подготовка";
  }
}

function getDefaultMessage(
  status: ManualReportLoadJobStatus,
  errorMessage: string | null,
  fallbackMessage: string,
) {
  switch (status) {
    case "Pending":
      return "Загрузка отчётов поставлена в очередь.";
    case "InProgress":
      return "Загрузка отчётов выполняется.";
    case "Completed":
      return "Загрузка отчётов завершена.";
    case "CompletedWithErrors":
      return errorMessage || "Загрузка завершена с предупреждениями.";
    case "Failed":
      return errorMessage || "Не удалось завершить загрузку отчётов.";
    default:
      return fallbackMessage;
  }
}

export function normalizeManualReportLoadState(
  payload: unknown,
  fallbackMessage = "Статус загрузки обновлён.",
): ManualReportLoadJobState | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const candidate = payload as Record<string, unknown>;
  const jobId = readString(candidate.jobId);

  if (!jobId) {
    return null;
  }

  const status =
    typeof candidate.status === "string" &&
    MANUAL_REPORT_LOAD_STATUS_SET.has(candidate.status)
      ? (candidate.status as ManualReportLoadJobStatus)
      : "Pending";

  const errorMessage = readString(candidate.errorMessage);
  const durationMs = readNumber(candidate.durationMs);
  const completedSteps = toNonNegativeInteger(candidate.completedSteps, 0);
  const rawTotalSteps = toNonNegativeInteger(candidate.totalSteps, 0);
  const totalSteps =
    rawTotalSteps > 0 ? Math.max(rawTotalSteps, completedSteps) : rawTotalSteps;

  const calculatedProgress =
    totalSteps > 0
      ? clampPercent((completedSteps / totalSteps) * 100)
      : status === "Completed" || status === "CompletedWithErrors"
        ? 100
        : 0;

  let progressPercent = clampPercent(
    readNumber(candidate.progressPercent) ?? calculatedProgress,
  );

  if (status === "Completed" || status === "CompletedWithErrors") {
    progressPercent = 100;
  }

  const totalLogs = toNonNegativeInteger(candidate.totalLogs, 0);
  const successLogs = toNonNegativeInteger(candidate.successLogs, 0);

  let failedLogsCount = 0;
  let failedLogItems: string[] | undefined;

  if (Array.isArray(candidate.failedLogs)) {
    failedLogItems = candidate.failedLogs
      .map((item) =>
        typeof item === "string" ? item.trim() : JSON.stringify(item),
      )
      .filter(Boolean);
    failedLogsCount = failedLogItems.length;
  } else if (typeof candidate.failedLogs === "number") {
    failedLogsCount = Math.max(0, Math.round(candidate.failedLogs));
  } else if (
    typeof candidate.failedLogs === "string" &&
    candidate.failedLogs.trim()
  ) {
    const trimmedValue = candidate.failedLogs.trim();
    const parsedFailedCount = Number(trimmedValue);

    if (Number.isFinite(parsedFailedCount)) {
      failedLogsCount = Math.max(0, Math.round(parsedFailedCount));
    } else {
      failedLogItems = [trimmedValue];
      failedLogsCount = 1;
    }
  }

  const isFinished =
    typeof candidate.isFinished === "boolean"
      ? candidate.isFinished
      : isReportLoadFinished(status);

  const message =
    readString(candidate.message) ||
    getDefaultMessage(status, errorMessage, fallbackMessage);

  const normalizedDurationText =
    readString(candidate.durationText) ||
    (durationMs !== null ? formatDurationText(durationMs) : "00:00");

  return {
    jobId,
    companyId: readString(candidate.companyId),
    status,
    dateFrom: normalizeDateOnly(candidate.dateFrom),
    dateTo: normalizeDateOnly(candidate.dateTo),
    createdAt: readString(candidate.createdAt),
    startedAt: readString(candidate.startedAt),
    finishedAt: readString(candidate.finishedAt),
    durationMs: durationMs !== null ? Math.max(0, Math.round(durationMs)) : null,
    durationText: normalizedDurationText,
    currentStageCode: readString(candidate.currentStageCode),
    currentStageName:
      readString(candidate.currentStageName) || getDefaultStageName(status),
    currentStepCode: readString(candidate.currentStepCode),
    currentStepName:
      readString(candidate.currentStepName) || getDefaultStepName(status),
    completedSteps,
    totalSteps,
    progressPercent,
    totalLogs,
    successLogs,
    failedLogsCount,
    failedLogItems: failedLogItems?.length ? failedLogItems : undefined,
    message,
    errorMessage,
    isFinished,
  };
}

export function normalizeManualReportLoadHistory(
  payload: unknown,
  fallbackMessage = "История загрузок обновлена.",
) {
  if (!Array.isArray(payload)) {
    return [] as ManualReportLoadJobState[];
  }

  return payload
    .map((item) => normalizeManualReportLoadState(item, fallbackMessage))
    .filter((item): item is ManualReportLoadJobState => item !== null);
}
