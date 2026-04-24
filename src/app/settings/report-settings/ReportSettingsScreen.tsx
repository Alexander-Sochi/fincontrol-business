"use client";

import { type ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format, startOfMonth } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  Clock3,
  FileUp,
  LoaderCircle,
  RefreshCw,
  Rocket,
  ShieldAlert,
  Sparkles,
  Store,
} from "lucide-react";
import { toast } from "sonner";

import DatePicker from "@/components/DatePicker/DatePicker";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fetchWbReports, fetchWbReportsByDateRange } from "@/lib/accountDataWb";
import {
  ADVANCED_SETTINGS_TIME_ZONE_STUB,
  normalizeAdvancedSettings,
  toPickerDate,
  toUtcStartOfDayISOString,
} from "@/lib/advancedSettings";
import {
  isReportLoadActive,
  type ManualReportLoadJobState,
  normalizeManualReportLoadHistory,
  normalizeManualReportLoadState,
} from "@/lib/reportLoad";
import { cn } from "@/lib/utils";

const POLL_INTERVAL_MS = 4000;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

function formatApiDate(value: Date) {
  return format(value, "yyyy-MM-dd");
}

function toDateOnlyKey(value: string | null) {
  if (!value) {
    return null;
  }

  const dateOnlyMatch = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return dateOnlyMatch?.[1] ?? null;
}

function formatHumanDate(value: Date | string | null) {
  if (!value) {
    return "Не выбрано";
  }

  const date =
    typeof value === "string"
      ? new Date(
          DATE_ONLY_PATTERN.test(value.trim()) ? `${value.trim()}T00:00:00` : value,
        )
      : value;

  if (Number.isNaN(date.getTime())) {
    return "Не выбрано";
  }

  return dateFormatter.format(date);
}

function formatHumanDateTime(value: string | null) {
  if (!value) {
    return "Ещё не запускали";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Ещё не запускали";
  }

  return dateTimeFormatter.format(date);
}

function formatPeriodText(
  dateFrom: Date | string | null,
  dateTo: Date | string | null,
) {
  if (!dateFrom || !dateTo) {
    return "Выберите период";
  }

  return `${formatHumanDate(dateFrom)} - ${formatHumanDate(dateTo)}`;
}

async function readErrorMessage(response: Response, fallback: string) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      const payload = (await response.json()) as
        | { message?: string; error?: string }
        | null;

      return payload?.message || payload?.error || fallback;
    } catch {
      return fallback;
    }
  }

  try {
    const text = await response.text();
    return text.trim() || fallback;
  } catch {
    return fallback;
  }
}

function getStatusLabel(
  jobState: ManualReportLoadJobState | null,
  isLaunching: boolean,
) {
  if (isLaunching) {
    return "Запускаем загрузку";
  }

  switch (jobState?.status) {
    case "Pending":
      return "Задача в очереди";
    case "InProgress":
      return "Загрузка выполняется";
    case "Completed":
      return "Загрузка завершена";
    case "CompletedWithErrors":
      return "Завершено с предупреждениями";
    case "Failed":
      return "Загрузка не выполнена";
    default:
      return "Готово к запуску";
  }
}

function getStatusTone(
  jobState: ManualReportLoadJobState | null,
  isLaunching: boolean,
) {
  if (isLaunching || jobState?.status === "Pending" || jobState?.status === "InProgress") {
    return "blue";
  }

  if (jobState?.status === "Completed") {
    return "emerald";
  }

  if (jobState?.status === "CompletedWithErrors") {
    return "amber";
  }

  if (jobState?.status === "Failed") {
    return "rose";
  }

  return "slate";
}

function getProgressPalette(jobState: ManualReportLoadJobState | null) {
  if (jobState?.status === "Completed") {
    return {
      shell: "border-emerald-200 bg-emerald-50/75",
      track: "border-emerald-100 bg-white/80",
      fill: "bg-emerald-500",
    };
  }

  if (jobState?.status === "CompletedWithErrors") {
    return {
      shell: "border-amber-200 bg-amber-50/80",
      track: "border-amber-100 bg-white/80",
      fill: "bg-amber-500",
    };
  }

  if (jobState?.status === "Failed") {
    return {
      shell: "border-rose-200 bg-rose-50/80",
      track: "border-rose-100 bg-white/80",
      fill: "bg-rose-500",
    };
  }

  return {
    shell: "border-blue-200 bg-blue-50/75",
    track: "border-blue-100 bg-white/80",
    fill: "bg-blue-500",
  };
}

function getProgressNarrative(jobState: ManualReportLoadJobState | null) {
  switch (jobState?.status) {
    case "Pending":
      return "Задача уже создана. Как только сервис начнёт обработку, здесь появятся текущий этап и шаг загрузки.";
    case "InProgress":
      return "Следим за ходом загрузки в реальном времени: показываем этап, текущий шаг и время выполнения по выбранному периоду.";
    case "Completed":
      return "Все отчёты за выбранный период загружены. Свежие данные страницы подтягиваются автоматически сразу после завершения.";
    case "CompletedWithErrors":
      return "Основная загрузка завершилась, но часть данных требует внимания. Мы всё равно обновим страницу и покажем, что именно нужно проверить.";
    case "Failed":
      return "Загрузка остановилась до завершения. Автоматическое обновление данных не запускается, чтобы не подменить текущую картину неполным результатом.";
    default:
      return "После запуска на этой панели появится полный прогресс загрузки: процент, этап, шаг и время выполнения.";
  }
}

function getCompletionSummary(jobState: ManualReportLoadJobState) {
  if (jobState.totalSteps > 0) {
    return `${jobState.completedSteps} из ${jobState.totalSteps} шагов`;
  }

  if (jobState.completedSteps > 0) {
    return `${jobState.completedSteps} шагов обработано`;
  }

  return "Количество шагов обновится по мере обработки";
}

function DateFieldCard({
  label,
  helper,
  value,
  onChange,
}: {
  label: string;
  helper: string;
  value: Date | null;
  onChange: (value: Date | null) => void;
}) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white/95 p-5 shadow-[0_22px_55px_-40px_rgba(15,23,42,0.22)]">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        <CalendarRange className="h-4 w-4 text-blue-600" />
        {label}
      </div>

      <div className="mt-4">
        <DatePicker
          field={{ value, onChange }}
          buttonClassName="!h-12 !w-full !justify-between rounded-2xl border-slate-200 bg-slate-50/85 px-4 text-sm font-medium text-slate-900 shadow-sm hover:bg-white"
          popoverClassName="rounded-[24px] border border-slate-200 bg-white p-0 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]"
        />
      </div>

      <p className="mt-3 text-sm leading-6 text-slate-500">{helper}</p>
    </div>
  );
}

function StatusBadge({
  jobState,
  isLaunching,
}: {
  jobState: ManualReportLoadJobState | null;
  isLaunching: boolean;
}) {
  const toneClassName = {
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    rose: "border-rose-200 bg-rose-50 text-rose-700",
    slate: "border-slate-200 bg-white text-slate-600",
  }[getStatusTone(jobState, isLaunching)];

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
        toneClassName,
      )}
    >
      {isLaunching || jobState?.status === "Pending" || jobState?.status === "InProgress" ? (
        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
      ) : jobState?.status === "CompletedWithErrors" ? (
        <ShieldAlert className="h-3.5 w-3.5" />
      ) : jobState?.status === "Failed" ? (
        <AlertTriangle className="h-3.5 w-3.5" />
      ) : (
        <CheckCircle2 className="h-3.5 w-3.5" />
      )}
      {getStatusLabel(jobState, isLaunching)}
    </div>
  );
}

function ProgressStatCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-[22px] border border-white/80 bg-white/85 px-4 py-4 shadow-[0_16px_40px_-34px_rgba(15,23,42,0.25)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            {label}
          </div>
          <div className="mt-2 text-base font-semibold leading-6 text-slate-950">
            {value}
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
          {icon}
        </div>
      </div>
    </div>
  );
}

function HistoryRow({
  item,
  isCurrent,
}: {
  item: ManualReportLoadJobState;
  isCurrent: boolean;
}) {
  const toneClassName = {
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    rose: "border-rose-200 bg-rose-50 text-rose-700",
    slate: "border-slate-200 bg-white text-slate-600",
  }[getStatusTone(item, false)];

  return (
    <div className="rounded-[24px] border border-slate-200 bg-white/90 px-4 py-4 shadow-[0_18px_50px_-42px_rgba(15,23,42,0.2)]">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-sm font-semibold text-slate-950">
              {formatHumanDateTime(item.createdAt)}
            </div>
            {isCurrent ? (
              <div className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-700">
                Текущий запуск
              </div>
            ) : null}
          </div>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            {formatPeriodText(item.dateFrom, item.dateTo)}
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {item.currentStageName} · {item.currentStepName}
          </p>
        </div>

        <div
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
            toneClassName,
          )}
        >
          {getStatusLabel(item, false)}
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <div className="rounded-[18px] border border-slate-200 bg-slate-50/75 px-3 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Время
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-950">
            {item.durationText}
          </div>
        </div>
        <div className="rounded-[18px] border border-slate-200 bg-slate-50/75 px-3 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Прогресс
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-950">
            {item.progressPercent}%
          </div>
        </div>
        <div className="rounded-[18px] border border-slate-200 bg-slate-50/75 px-3 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Успешно
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-950">
            {item.successLogs}
          </div>
        </div>
        <div className="rounded-[18px] border border-slate-200 bg-slate-50/75 px-3 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Ошибки
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-950">
            {item.failedLogsCount}
          </div>
        </div>
      </div>

      {item.errorMessage ? (
        <p className="mt-3 text-sm leading-6 text-slate-500">
          {item.errorMessage}
        </p>
      ) : null}
    </div>
  );
}

export default function ReportSettingsScreen() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const [dateFrom, setDateFrom] = useState<Date | null>(() =>
    startOfMonth(new Date()),
  );
  const [dateTo, setDateTo] = useState<Date | null>(() => new Date());
  const [reportStartDate, setReportStartDate] = useState<Date | null>(null);
  const [savedReportStartDate, setSavedReportStartDate] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [isLoadingAdvancedSettings, setIsLoadingAdvancedSettings] = useState(true);
  const [isSavingAdvancedSettings, setIsSavingAdvancedSettings] = useState(false);
  const [advancedSettingsError, setAdvancedSettingsError] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const [isPollingCurrentStatus, setIsPollingCurrentStatus] = useState(false);
  const [isLoadingCurrentStatus, setIsLoadingCurrentStatus] = useState(false);
  const [isRefreshingReports, setIsRefreshingReports] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [statusRefreshError, setStatusRefreshError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [activeRange, setActiveRange] = useState<{
    dateFrom: string;
    dateTo: string;
  } | null>(null);
  const [jobHistory, setJobHistory] = useState<ManualReportLoadJobState[]>([]);
  const [historyReloadKey, setHistoryReloadKey] = useState(0);
  const [historySyncedJobId, setHistorySyncedJobId] = useState<string | null>(null);
  const [autoRefreshJobId, setAutoRefreshJobId] = useState<string | null>(null);
  const [refreshedJobId, setRefreshedJobId] = useState<string | null>(null);
  const [jobState, setJobState] = useState<ManualReportLoadJobState | null>(null);

  const selectedPeriodLabel = formatPeriodText(dateFrom, dateTo);
  const effectiveCompanyId = companyId ?? jobState?.companyId ?? null;
  const activeRangeDateFrom = activeRange?.dateFrom ?? jobState?.dateFrom ?? null;
  const activeRangeDateTo = activeRange?.dateTo ?? jobState?.dateTo ?? null;
  const activePeriodLabel =
    activeRangeDateFrom && activeRangeDateTo
      ? formatPeriodText(activeRangeDateFrom, activeRangeDateTo)
    : selectedPeriodLabel;
  const isJobBusy = Boolean(isPollingCurrentStatus || (jobState && !jobState.isFinished));
  const progressPalette = getProgressPalette(jobState);
  const reportStartDateLabel = reportStartDate
    ? formatHumanDate(reportStartDate)
    : "Выберите дату начала загрузки отчётов";

  useEffect(() => {
    let isCancelled = false;

    const loadAdvancedSettings = async () => {
      setIsLoadingAdvancedSettings(true);

      try {
        const response = await fetch("/api/advanced-settings", {
          cache: "no-store",
        });

        if (response.status === 404) {
          if (!isCancelled) {
            setAdvancedSettingsError(null);
            setReportStartDate(null);
            setSavedReportStartDate(null);
          }
          return;
        }

        if (!response.ok) {
          if (!isCancelled) {
            setAdvancedSettingsError(
              await readErrorMessage(
                response,
                "Не удалось получить дату начала загрузки отчётов.",
              ),
            );
          }
          return;
        }

        const payload = await response.json();
        const normalizedSettings = normalizeAdvancedSettings(payload);

        if (!isCancelled) {
          setAdvancedSettingsError(null);
          setSavedReportStartDate(normalizedSettings?.reportStartDate ?? null);
          setReportStartDate(toPickerDate(normalizedSettings?.reportStartDate ?? null));
        }
      } catch (error) {
        if (!isCancelled) {
          setAdvancedSettingsError(
            error instanceof Error
              ? error.message
              : "Не удалось получить дату начала загрузки отчётов.",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingAdvancedSettings(false);
        }
      }
    };

    void loadAdvancedSettings();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadCompanyId = async () => {
      try {
        const response = await fetch("/api/auth/user", {
          cache: "no-store",
        });

        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as
          | { success?: boolean; data?: { CompanyId?: string | null } }
          | null;
        const nextCompanyId =
          payload?.success && typeof payload.data?.CompanyId === "string"
            ? payload.data.CompanyId.trim()
            : "";

        if (!isCancelled && nextCompanyId) {
          setCompanyId((currentCompanyId) => currentCompanyId || nextCompanyId);
        }
      } catch {
        return;
      }
    };

    void loadCompanyId();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!effectiveCompanyId) {
      return;
    }

    let isCancelled = false;

    const loadHistory = async () => {
      setIsLoadingHistory(true);

      try {
        const response = await fetch(
          `/api/report-load/manual/company/${effectiveCompanyId}/history?take=20`,
          { cache: "no-store" },
        );

        if (response.status === 404) {
          if (!isCancelled) {
            setHistoryError(null);
            setJobHistory([]);
          }
          return;
        }

        if (!response.ok) {
          if (!isCancelled) {
            setHistoryError(
              await readErrorMessage(
                response,
                "Не удалось получить историю загрузок отчётов.",
              ),
            );
          }
          return;
        }

        const payload = await response.json();
        const normalizedHistory = normalizeManualReportLoadHistory(
          payload,
          "История загрузок обновлена.",
        );

        if (!isCancelled) {
          setHistoryError(null);
          setJobHistory(normalizedHistory);
        }
      } catch (error) {
        if (!isCancelled) {
          setHistoryError(
            error instanceof Error
              ? error.message
              : "Не удалось получить историю загрузок отчётов.",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingHistory(false);
        }
      }
    };

    void loadHistory();

    return () => {
      isCancelled = true;
    };
  }, [effectiveCompanyId, historyReloadKey]);

  useEffect(() => {
    if (!effectiveCompanyId) {
      return;
    }

    let isCancelled = false;

    const loadCurrentStatus = async () => {
      setIsLoadingCurrentStatus(true);

      try {
        const response = await fetch(
          `/api/report-load/manual/company/${effectiveCompanyId}`,
          { cache: "no-store" },
        );

        if (response.status === 404) {
          if (!isCancelled) {
            setStatusRefreshError(null);
            setIsPollingCurrentStatus(false);
          }
          return;
        }

        if (!response.ok) {
          if (!isCancelled) {
            setStatusRefreshError(
              await readErrorMessage(
                response,
                "Не удалось получить текущий статус загрузки.",
              ),
            );
          }
          return;
        }

        const payload = await response.json();
        const normalized = normalizeManualReportLoadState(
          payload,
          "Текущий статус загрузки обновлён.",
        );

        if (!isCancelled && normalized) {
          setStatusRefreshError(null);
          setCompanyId(normalized.companyId ?? effectiveCompanyId);
          setJobState((currentState) => currentState ?? normalized);
          setIsPollingCurrentStatus(isReportLoadActive(normalized.status));
          if (isReportLoadActive(normalized.status)) {
            setAutoRefreshJobId(normalized.jobId);
          }
        }
      } catch (error) {
        if (!isCancelled) {
          setStatusRefreshError(
            error instanceof Error
              ? error.message
              : "Не удалось получить текущий статус загрузки.",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingCurrentStatus(false);
        }
      }
    };

    void loadCurrentStatus();

    return () => {
      isCancelled = true;
    };
  }, [effectiveCompanyId]);

  useEffect(() => {
    if (!effectiveCompanyId || !isPollingCurrentStatus) {
      return;
    }

    let isCancelled = false;

    const pollStatus = async () => {
      try {
        const response = await fetch(
          `/api/report-load/manual/company/${effectiveCompanyId}`,
          { cache: "no-store" },
        );

        if (response.status === 404) {
          if (!isCancelled) {
            setIsPollingCurrentStatus(false);
            setStatusRefreshError(null);
          }
          return;
        }

        if (!response.ok) {
          if (!isCancelled) {
            setStatusRefreshError(
              await readErrorMessage(
                response,
                "Не удалось получить текущий статус загрузки.",
              ),
            );
          }
          return;
        }

        const payload = await response.json();
        const normalized = normalizeManualReportLoadState(
          payload,
          "Статус загрузки обновлён.",
        );

        if (!isCancelled && normalized) {
          setStatusRefreshError(null);
          setCompanyId(normalized.companyId ?? effectiveCompanyId);
          setJobState(normalized);
          setIsPollingCurrentStatus(isReportLoadActive(normalized.status));
          if (isReportLoadActive(normalized.status)) {
            setAutoRefreshJobId(normalized.jobId);
          }
        }
      } catch (error) {
        if (!isCancelled) {
          setStatusRefreshError(
            error instanceof Error
              ? error.message
              : "Не удалось получить текущий статус загрузки.",
          );
        }
      }
    };

    void pollStatus();
    const intervalId = window.setInterval(() => {
      void pollStatus();
    }, POLL_INTERVAL_MS);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
    };
  }, [effectiveCompanyId, isPollingCurrentStatus]);

  useEffect(() => {
    if (!effectiveCompanyId || !jobState?.jobId || isReportLoadActive(jobState.status)) {
      return;
    }

    if (historySyncedJobId === jobState.jobId) {
      return;
    }

    setHistorySyncedJobId(jobState.jobId);
    setHistoryReloadKey((currentKey) => currentKey + 1);
  }, [
    effectiveCompanyId,
    historySyncedJobId,
    jobState?.jobId,
    jobState?.status,
  ]);

  useEffect(() => {
    if (
      !jobState?.jobId ||
      autoRefreshJobId !== jobState.jobId ||
      !activeRangeDateFrom ||
      !activeRangeDateTo ||
      refreshedJobId === jobState.jobId ||
      (jobState.status !== "Completed" &&
        jobState.status !== "CompletedWithErrors")
    ) {
      return;
    }

    let isCancelled = false;

    const refreshReports = async () => {
      setIsRefreshingReports(true);

      try {
        await Promise.allSettled([
          fetchWbReports(),
          fetchWbReportsByDateRange(activeRangeDateFrom, activeRangeDateTo),
        ]);

        if (!isCancelled) {
          setRefreshedJobId(jobState.jobId);
          router.refresh();
        }
      } finally {
        if (!isCancelled) {
          setIsRefreshingReports(false);
        }
      }
    };

    void refreshReports();

    return () => {
      isCancelled = true;
    };
  }, [
    activeRangeDateFrom,
    activeRangeDateTo,
    autoRefreshJobId,
    jobState?.jobId,
    jobState?.status,
    refreshedJobId,
    router,
  ]);

  async function handleReportStartDateChange(nextDate: Date | null) {
    setReportStartDate(nextDate);
    setAdvancedSettingsError(null);

    if (!nextDate) {
      return;
    }

    const nextDateKey = formatApiDate(nextDate);

    if (toDateOnlyKey(savedReportStartDate) === nextDateKey) {
      return;
    }

    setIsSavingAdvancedSettings(true);

    try {
      const response = await fetch("/api/advanced-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reportStartDate: toUtcStartOfDayISOString(nextDate),
          timeZone: ADVANCED_SETTINGS_TIME_ZONE_STUB,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось сохранить дату начала загрузки отчётов.",
          ),
        );
      }

      const payload = await response.json().catch(() => null);
      const normalizedSettings = normalizeAdvancedSettings(payload);
      const persistedValue =
        normalizedSettings?.reportStartDate ?? toUtcStartOfDayISOString(nextDate);

      setSavedReportStartDate(persistedValue);
      setReportStartDate(toPickerDate(persistedValue));
      toast.success("Дата начала загрузки отчётов сохранена.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Не удалось сохранить дату начала загрузки отчётов.";
      setAdvancedSettingsError(message);
      toast.error(message);
    } finally {
      setIsSavingAdvancedSettings(false);
    }
  }

  async function handleLaunch() {
    if (isJobBusy) {
      toast.info("Дождитесь завершения текущей загрузки отчётов.");
      return;
    }

    if (!dateFrom || !dateTo) {
      toast.error("Выберите дату начала и дату окончания периода.");
      return;
    }

    if (dateFrom.getTime() > dateTo.getTime()) {
      toast.error("Дата начала периода не может быть позже даты окончания.");
      return;
    }

    const nextRange = {
      dateFrom: formatApiDate(dateFrom),
      dateTo: formatApiDate(dateTo),
    };

    setIsLaunching(true);
    setIsPollingCurrentStatus(false);
    setStatusRefreshError(null);
    setHistoryError(null);
    setRefreshedJobId(null);
    setHistorySyncedJobId(null);
    setAutoRefreshJobId(null);

    try {
      const response = await fetch("/api/report-load/manual/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(nextRange),
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось запустить загрузку отчётов.",
          ),
        );
      }

      const payload = await response.json();
      const normalized = normalizeManualReportLoadState(
        payload,
        "Загрузка отчётов запущена.",
      );

      if (!normalized?.jobId) {
        throw new Error("Сервис не вернул идентификатор задачи загрузки.");
      }

      setActiveRange({
        dateFrom: normalized.dateFrom ?? nextRange.dateFrom,
        dateTo: normalized.dateTo ?? nextRange.dateTo,
      });
      setCompanyId(normalized.companyId ?? effectiveCompanyId);
      setJobState(normalized);
      setIsPollingCurrentStatus(isReportLoadActive(normalized.status));
      setAutoRefreshJobId(normalized.jobId);
      setHistoryReloadKey((currentKey) => currentKey + 1);
      toast.success(normalized.message || "Загрузка отчётов запущена.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Не удалось запустить загрузку отчётов.",
      );
    } finally {
      setIsLaunching(false);
    }
  }

  return (
    <motion.div
      initial={
        shouldReduceMotion
          ? { opacity: 0 }
          : {
              opacity: 0.55,
              y: 18,
              filter: "blur(8px)",
              clipPath: "inset(0 0 100% 0 round 28px)",
            }
      }
      animate={
        shouldReduceMotion
          ? { opacity: 1 }
          : {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              clipPath: "inset(0 0 0% 0 round 28px)",
            }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0.14 }
          : {
              opacity: { duration: 0.26, ease: "easeOut" },
              y: { type: "spring", stiffness: 180, damping: 24, mass: 0.9 },
              filter: { duration: 0.22, ease: "easeOut" },
              clipPath: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
            }
      }
      className="space-y-6 pb-12 pt-6"
    >
      <ReportHero
        eyebrow="Настройка отчётов"
        title="Ручная загрузка отчётов Wildberries за выбранный период"
        description="Выберите даты, запустите задачу и наблюдайте за её выполнением прямо на странице. Мы показываем прогресс, текущий этап, шаг и время обработки, а после успешного завершения подтягиваем свежие данные автоматически."
        pills={
          <>
            <ReportPill icon={<Store className="h-4 w-4" />} label="Wildberries" />
            <ReportPill
              icon={<CalendarRange className="h-4 w-4" />}
              label="Выбор периода"
              accent="blue"
            />
            <ReportPill
              icon={<Sparkles className="h-4 w-4" />}
              label="Мониторинг прогресса"
              accent="emerald"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Период загрузки"
          value={selectedPeriodLabel}
          description="Именно за эти даты будет создана задача на загрузку и обновление отчётов."
          icon={<CalendarRange className="h-5 w-5" />}
          tone="amber"
        />
        <ReportMetricCard
          label="Прогресс"
          value={jobState ? `${jobState.progressPercent}%` : "0%"}
          description={
            jobState
              ? getCompletionSummary(jobState)
              : "После запуска здесь появится прогресс по шагам загрузки."
          }
          icon={<Sparkles className="h-5 w-5" />}
          tone={
            jobState?.status === "Completed"
              ? "emerald"
              : jobState?.status === "CompletedWithErrors"
                ? "amber"
                : jobState?.status === "Failed"
                  ? "rose"
                  : "blue"
          }
        />
        <ReportMetricCard
          label="Текущий этап"
          value={jobState?.currentStageName || "Ожидание запуска"}
          description={
            jobState?.currentStepName ||
            "Выберите период и запустите загрузку, чтобы увидеть ход обработки."
          }
          icon={<FileUp className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Время выполнения"
          value={jobState?.durationText || "00:00"}
          description={
            jobState
              ? `Последнее обновление статуса: ${formatHumanDateTime(
                  jobState.finishedAt || jobState.startedAt || jobState.createdAt,
                )}`
              : "Во время загрузки показатель будет обновляться автоматически."
          }
          icon={<Clock3 className="h-5 w-5" />}
          tone="slate"
        />
      </ReportMetricsGrid>

      <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.32)] backdrop-blur">
        <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-700">
                Расширенные настройки
              </div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                Дата начала загрузки всех отчётов маркетплейса
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Эта дата задаёт, с какого дня система должна начинать загрузку
                отчётности из маркетплейса. Мы подгружаем текущее значение при
                открытии страницы и сохраняем новое сразу после выбора.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
              {isSavingAdvancedSettings ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin text-blue-600" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              )}
              {isSavingAdvancedSettings ? "Сохраняем" : "Автосохранение"}
            </div>
          </div>
        </div>

        <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_320px]">
          <div className="rounded-[28px] border border-slate-200 bg-white/95 p-5 shadow-[0_22px_55px_-40px_rgba(15,23,42,0.22)]">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              <CalendarRange className="h-4 w-4 text-blue-600" />
              Дата старта отчётности
            </div>

            <div className="mt-4">
              <DatePicker
                field={{
                  value: reportStartDate,
                  onChange: (value) => {
                    void handleReportStartDateChange(value);
                  },
                }}
                buttonClassName="!h-12 !w-full !justify-between rounded-2xl border-slate-200 bg-slate-50/85 px-4 text-sm font-medium text-slate-900 shadow-sm hover:bg-white"
                popoverClassName="rounded-[24px] border border-slate-200 bg-white p-0 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]"
              />
            </div>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              {isLoadingAdvancedSettings
                ? "Загружаем текущую дату начала загрузки отчётов."
                : reportStartDate
                  ? `Сейчас выбрана дата ${reportStartDateLabel}. С этого дня платформа будет учитывать старт загрузки отчётов маркетплейса.`
                  : "Выберите дату начала загрузки отчётов, чтобы платформа знала, с какого дня начинать загрузку всей отчётности."}
            </p>

            {advancedSettingsError ? (
              <div className="mt-4 rounded-[20px] border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm leading-6 text-slate-700">
                {advancedSettingsError}
              </div>
            ) : null}
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(255,255,255,0.98))] p-5 shadow-[0_22px_55px_-40px_rgba(15,23,42,0.22)]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Что это даёт
            </div>
            <div className="mt-3 space-y-3">
              {[
                "Дата помогает зафиксировать стартовую точку для загрузки всей отчётности маркетплейса.",
                "Если дата уже сохранена, страница показывает её сразу при открытии.",
                "После выбора значение сохраняется автоматически, без отдельной кнопки.",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-[20px] border border-slate-200 bg-white/90 px-4 py-3 text-sm leading-6 text-slate-600"
                >
                  {item}
                </div>
              ))}

              <div className="rounded-[20px] border border-blue-200 bg-blue-50/70 px-4 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-700">
                  Текущее значение
                </div>
                <div className="mt-2 text-base font-semibold text-slate-950">
                  {reportStartDateLabel}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.18fr)_390px]">
        <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.32)] backdrop-blur">
          <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                  Загрузка по периоду
                </div>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  Выберите даты и запустите обновление отчётов
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Период задаёт, за какие даты мы загрузим отчёты Wildberries в
                  систему. После запуска задача начнёт выполняться в фоне, а эта
                  страница будет показывать её прогресс и итоговый результат.
                </p>
              </div>

              <StatusBadge jobState={jobState} isLaunching={isLaunching} />
            </div>
          </div>

          <div className="space-y-6 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(255,255,255,0.98))] p-4 sm:p-6">
            <div className="grid gap-4 lg:grid-cols-2">
              <DateFieldCard
                label="Дата начала отчётов"
                helper="С этой даты начнётся подбор и загрузка отчётов за выбранный период."
                value={dateFrom}
                onChange={setDateFrom}
              />
              <DateFieldCard
                label="Дата конца загрузки"
                helper="По эту дату включительно будут загружены и обновлены отчёты."
                value={dateTo}
                onChange={setDateTo}
              />
            </div>

            <div className="rounded-[30px] border border-slate-200 bg-white/90 p-5 shadow-[0_20px_50px_-38px_rgba(15,23,42,0.22)]">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    <CalendarRange className="h-3.5 w-3.5 text-blue-600" />
                    Что вы получите
                  </div>
                  <h3 className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
                    Загрузим отчёты за период {selectedPeriodLabel}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    После запуска вы увидите, как задача движется по этапам.
                    Когда обработка завершится, страница автоматически подтянет
                    обновлённые данные за этот период.
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={handleLaunch}
                  disabled={isLaunching || isJobBusy || !dateFrom || !dateTo}
                  className="h-12 rounded-2xl px-6 text-base"
                >
                  {isLaunching || isJobBusy ? (
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Rocket className="mr-2 h-4 w-4" />
                  )}
                  {isLaunching
                    ? "Запускаем загрузку"
                    : isJobBusy
                      ? "Загрузка выполняется"
                      : "Запустить загрузку"}
                </Button>
              </div>
            </div>

            {jobState ? (
              <section
                className={cn(
                  "rounded-[30px] border p-5 shadow-[0_20px_50px_-38px_rgba(15,23,42,0.22)]",
                  progressPalette.shell,
                )}
              >
                <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                  <div className="max-w-2xl">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                      {jobState.isFinished ? "Результат загрузки" : "Прогресс загрузки"}
                    </div>
                    <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
                      {getStatusLabel(jobState, false)}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {jobState.message}
                    </p>
                  </div>

                  <div className="rounded-[24px] border border-white/80 bg-white/90 px-5 py-4 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.25)]">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Готовность
                    </div>
                    <div className="mt-2 flex items-end gap-3">
                      <div className="text-3xl font-semibold tracking-tight text-slate-950">
                        {jobState.progressPercent}%
                      </div>
                      <div className="pb-1 text-sm text-slate-500">
                        {getCompletionSummary(jobState)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between gap-4 text-sm font-medium text-slate-700">
                    <span>{jobState.currentStageName}</span>
                    <span>
                      {jobState.totalSteps > 0
                        ? `${jobState.completedSteps}/${jobState.totalSteps}`
                        : `${jobState.completedSteps}`}
                    </span>
                  </div>
                  <div
                    className={cn(
                      "mt-3 overflow-hidden rounded-full border p-1",
                      progressPalette.track,
                    )}
                  >
                    <div
                      className={cn(
                        "h-2.5 rounded-full transition-all duration-500 ease-out",
                        progressPalette.fill,
                      )}
                      style={{ width: `${jobState.progressPercent}%` }}
                    />
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {getProgressNarrative(jobState)}
                  </p>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <ProgressStatCard
                    label="Текущий этап"
                    value={jobState.currentStageName}
                    description="Показываем этап обработки, на котором сейчас находится загрузка."
                    icon={<Sparkles className="h-5 w-5" />}
                  />
                  <ProgressStatCard
                    label="Текущий шаг"
                    value={jobState.currentStepName}
                    description={getCompletionSummary(jobState)}
                    icon={<FileUp className="h-5 w-5" />}
                  />
                  <ProgressStatCard
                    label="Время выполнения"
                    value={jobState.durationText}
                    description={`Запуск: ${formatHumanDateTime(
                      jobState.startedAt || jobState.createdAt,
                    )}`}
                    icon={<Clock3 className="h-5 w-5" />}
                  />
                  <ProgressStatCard
                    label="Период данных"
                    value={activePeriodLabel}
                    description={
                      jobState.failedLogsCount > 0
                        ? `Предупреждений: ${jobState.failedLogsCount}`
                        : "После завершения обновим отчётность за этот период."
                    }
                    icon={<CalendarRange className="h-5 w-5" />}
                  />
                </div>

                {jobState.status === "Completed" ? (
                  <div className="mt-5 rounded-[22px] border border-emerald-200 bg-white/85 px-4 py-4 text-sm leading-6 text-slate-700">
                    <span className="font-semibold text-slate-950">
                      Загрузка завершена:
                    </span>{" "}
                    отчёты за период {activePeriodLabel} успешно обновлены.
                    Итоговое время выполнения: {jobState.durationText}.
                  </div>
                ) : null}

                {jobState.status === "CompletedWithErrors" ? (
                  <div className="mt-5 rounded-[22px] border border-amber-200 bg-white/85 px-4 py-4 text-sm leading-6 text-slate-700">
                    <span className="font-semibold text-slate-950">
                      Загрузка завершена с предупреждениями:
                    </span>{" "}
                    {jobState.errorMessage ||
                      "часть отчётов не удалось обработать без замечаний."}{" "}
                    {jobState.failedLogsCount > 0
                      ? `Проблемных записей: ${jobState.failedLogsCount}.`
                      : null}
                  </div>
                ) : null}

                {jobState.failedLogItems?.length ? (
                  <div className="mt-5 space-y-2">
                    {jobState.failedLogItems.map((log) => (
                      <div
                        key={log}
                        className="rounded-[20px] border border-slate-200 bg-white/90 px-4 py-3 text-sm leading-6 text-slate-600"
                      >
                        {log}
                      </div>
                    ))}
                  </div>
                ) : null}

                {jobState.status === "Failed" ? (
                  <div className="mt-5 rounded-[22px] border border-rose-200 bg-white/85 px-4 py-4 text-sm leading-6 text-slate-700">
                    <span className="font-semibold text-slate-950">
                      Что помешало загрузке:
                    </span>{" "}
                    {jobState.errorMessage ||
                      "сервис вернул ошибку при выполнении задачи."}
                  </div>
                ) : null}

                {(jobState.status === "Completed" ||
                  jobState.status === "CompletedWithErrors") &&
                isRefreshingReports ? (
                  <div className="mt-5 flex items-center gap-2 rounded-[22px] border border-slate-200 bg-white/85 px-4 py-3 text-sm text-slate-600">
                    <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
                    Обновляем данные страницы после завершения загрузки отчётов.
                  </div>
                ) : null}

                {statusRefreshError && isReportLoadActive(jobState.status) ? (
                  <div className="mt-5 rounded-[22px] border border-amber-200 bg-white/85 px-4 py-3 text-sm leading-6 text-slate-600">
                    Временная проблема с обновлением статуса. Мы продолжим
                    опрашивать задачу автоматически. Причина: {statusRefreshError}
                  </div>
                ) : null}
              </section>
            ) : null}

            {!jobState && isLoadingCurrentStatus ? (
              <section className="rounded-[30px] border border-blue-200 bg-blue-50/70 p-5 shadow-[0_20px_50px_-38px_rgba(15,23,42,0.22)]">
                <div className="flex items-center gap-3 text-slate-700">
                  <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />
                  <div>
                    <div className="text-sm font-semibold text-slate-950">
                      Проверяем текущую загрузку
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Если по вашей компании уже запущена задача, мы покажем её
                      прогресс и историю на этой странице.
                    </p>
                  </div>
                </div>
              </section>
            ) : null}

            <section className="rounded-[30px] border border-slate-200 bg-white/90 p-5 shadow-[0_20px_50px_-38px_rgba(15,23,42,0.22)]">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    <Clock3 className="h-3.5 w-3.5 text-blue-600" />
                    История запусков
                  </div>
                  <h3 className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
                    Последние загрузки по компании
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Показываем последние задачи по вашей компании: дату запуска,
                    период, статус, время выполнения и итог по логам.
                  </p>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
                  {effectiveCompanyId
                    ? `Загрузок в истории: ${jobHistory.length}`
                    : "История появится после определения компании"}
                </div>
              </div>

              {historyError ? (
                <div className="mt-5 rounded-[22px] border border-amber-200 bg-amber-50/80 px-4 py-4 text-sm leading-6 text-slate-700">
                  {historyError}
                </div>
              ) : null}

              {!effectiveCompanyId ? (
                <div className="mt-5 rounded-[22px] border border-slate-200 bg-slate-50/80 px-4 py-4 text-sm leading-6 text-slate-600">
                  Ждём идентификатор компании, чтобы показать актуальную историю запусков.
                </div>
              ) : null}

              {effectiveCompanyId && isLoadingHistory && !jobHistory.length ? (
                <div className="mt-5 space-y-3">
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="h-28 rounded-[24px] border border-slate-200 bg-slate-50/80"
                    />
                  ))}
                </div>
              ) : null}

              {effectiveCompanyId && !isLoadingHistory && !jobHistory.length && !historyError ? (
                <div className="mt-5 rounded-[22px] border border-slate-200 bg-slate-50/80 px-4 py-4 text-sm leading-6 text-slate-600">
                  История запусков пока пуста. После первого запуска здесь
                  появятся завершённые и текущие задачи по загрузке отчётов.
                </div>
              ) : null}

              {jobHistory.length ? (
                <div className="mt-5 space-y-3">
                  {jobHistory.map((item) => (
                    <HistoryRow
                      key={item.jobId}
                      item={item}
                      isCurrent={jobState?.jobId === item.jobId}
                    />
                  ))}
                </div>
              ) : null}
            </section>
          </div>
        </Card>

        <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.32)] backdrop-blur xl:sticky xl:top-24 xl:self-start">
          <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Что делает эта страница
            </div>
            <div className="mt-1 text-lg font-semibold tracking-tight text-slate-950">
              Понятный запуск и контроль загрузки
            </div>
          </div>

          <div className="space-y-3 p-4 sm:p-6">
            {[
              {
                title: "Вы выбираете нужный период",
                text: "Дата начала и дата окончания определяют, за какие дни система загрузит отчёты Wildberries.",
              },
              {
                title: "Задача уходит в фоновую обработку",
                text: "После запуска не нужно держать всё под контролем вручную: экран сам показывает, что происходит прямо сейчас.",
              },
              {
                title: "Вы видите живой прогресс",
                text: "Показываем процент выполнения, текущий этап, шаг и время обработки, чтобы было понятно, где находится загрузка.",
              },
              {
                title: "После завершения данные обновляются",
                text: "Если загрузка закончилась успешно или с предупреждениями, страница автоматически подтянет свежие отчёты за выбранный период.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-[24px] border border-slate-200 bg-slate-50/85 px-4 py-4"
              >
                <div className="text-sm font-semibold text-slate-950">
                  {item.title}
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {item.text}
                </p>
              </div>
            ))}

            <div className="rounded-[24px] border border-blue-200 bg-white/90 px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Активный период
              </div>
              <div className="mt-2 text-base font-semibold text-slate-950">
                {activePeriodLabel}
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Именно за этот период система создаёт или отслеживает задачу на
                загрузку отчётов.
              </p>
            </div>

            {jobState ? (
              <div className="rounded-[24px] border border-slate-200 bg-white/90 px-4 py-4">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {isReportLoadActive(jobState.status) ? (
                    <LoaderCircle className="h-4 w-4 animate-spin text-blue-600" />
                  ) : jobState.status === "CompletedWithErrors" ? (
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                  ) : jobState.status === "Failed" ? (
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  )}
                  Текущее состояние
                </div>

                <div className="mt-3 text-base font-semibold text-slate-950">
                  {getStatusLabel(jobState, false)}
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {jobState.currentStageName} · {jobState.currentStepName}
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Время выполнения: {jobState.durationText}
                </p>
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </motion.div>
  );
}
