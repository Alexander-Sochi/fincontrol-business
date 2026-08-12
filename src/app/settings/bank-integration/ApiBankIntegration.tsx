"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Fingerprint,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Unplug,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  isActiveBankStatementSyncStatus,
  isTerminalBankStatementSyncStatus,
  useBankStatementSyncPolling,
} from "@/hooks/useBankStatementSyncPolling";
import {
  connectBankOAuth,
  createWbBankSyncRequest,
  disconnectBankOAuth,
  enqueueBankStatementSync,
  getBankOAuthStatus,
  getRussianBankErrorMessage,
  getSafeOAuthRedirectUrl,
  normalizeBankOAuthStatus,
  syncWbBankOperations,
  type BankOAuthProvider,
  type BankOAuthStatus,
  type BankStatementSyncJob,
  type BankStatementSyncStatusValue,
  type BankStatementSyncType,
} from "@/lib/bankIntegrationApi";
import { cn } from "@/lib/utils";

type SupportedBankProvider = BankOAuthProvider;
type BankProvider = BankOAuthProvider;

type StatusTone = "emerald" | "blue" | "rose" | "slate";

type BankConfig = {
  id: BankProvider;
  oauthProvider?: SupportedBankProvider;
  name: string;
  description: string;
  badgeClassName: string;
  logoSurfaceClassName: string;
  logoSrc: string;
  logoAlt: string;
  logoWidth: number;
  logoHeight: number;
  logoImageClassName?: string;
  logoFallbackText?: string;
  logoFallbackClassName?: string;
  glowClassName: string;
  supportsManualSync?: boolean;
  expiredStatusLabel?: string;
  reconnectButtonLabel?: string;
  connectedToast?: string;
  disconnectDescription?: string;
};

const BANKS: BankConfig[] = [
  {
    id: "tbank",
    oauthProvider: "tbank",
    name: "Т-Банк",
    description:
      "Подключите Т-Банк, и операции сами появятся в журнале. Без ручной загрузки выписок и лишней сверки.",
    badgeClassName: "border-amber-200 bg-amber-50 text-amber-700",
    logoSurfaceClassName: "border-amber-200 bg-amber-50/80",
    logoSrc: "/bank-logos/tbank.png",
    logoAlt: "Логотип Т-Банка",
    logoWidth: 96,
    logoHeight: 96,
    logoImageClassName:
      "h-14 w-14 rounded-[20px] shadow-[0_16px_26px_-18px_rgba(15,23,42,0.68)]",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(255,221,45,0.32),transparent_54%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "modulbank",
    oauthProvider: "modulbank",
    name: "Модульбанк",
    description:
      "Подключите Модульбанк, и операции сами появятся в журнале. Без ручной загрузки выписок и лишней сверки.",
    badgeClassName: "border-blue-200 bg-blue-50 text-blue-700",
    logoSurfaceClassName: "border-blue-200 bg-blue-50",
    logoSrc: "/bank-logos/modulbank.svg",
    logoAlt: "Логотип Модульбанка",
    logoWidth: 153,
    logoHeight: 153,
    logoImageClassName: "h-[72px] w-[72px] max-h-none max-w-none",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(7,45,160,0.18),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "raiffeisen",
    oauthProvider: "raiffeisen",
    name: "Райффайзенбанк",
    description:
      "Подключите Райффайзенбанк по OAuth 2.0, чтобы управлять банковским доступом в FinTandem.",
    badgeClassName: "border-yellow-300 bg-yellow-50 text-slate-800",
    logoSurfaceClassName: "border-yellow-300 bg-yellow-50",
    logoSrc: "/bank-logos/raiffeisen.svg",
    logoAlt: "Логотип Райффайзенбанка",
    logoWidth: 144,
    logoHeight: 40,
    logoImageClassName: "h-12 w-auto",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(255,242,0,0.3),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
    reconnectButtonLabel: "Переподключить",
    connectedToast: "Райффайзенбанк успешно подключён",
    disconnectDescription:
      "Доступ FinTandem к Райффайзенбанку будет отозван. Подключить банк снова можно в любой момент.",
  },
  {
    id: "wb-bank",
    oauthProvider: "wb-bank",
    name: "WB Банк",
    description:
      "Подключите WB Банк по OAuth 2.0, чтобы новые операции автоматически появлялись в журнале.",
    badgeClassName: "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700",
    logoSurfaceClassName: "border-fuchsia-200 bg-fuchsia-50",
    logoSrc: "/bank-logos/wb-bank.svg",
    logoAlt: "Логотип WB Банка",
    logoWidth: 176,
    logoHeight: 44,
    logoImageClassName: "h-11 w-auto",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(217,70,239,0.18),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
    supportsManualSync: true,
    expiredStatusLabel: "Срок подключения истёк",
    reconnectButtonLabel: "Обновить подключение",
    connectedToast: "WB Банк успешно подключён",
    disconnectDescription:
      "Автоматическая загрузка новых операций будет остановлена.",
  },
  {
    id: "sber",
    oauthProvider: "sber",
    name: "СберБизнес",
    description:
      "Подключите СберБизнес, и операции сами появятся в журнале. Без ручной загрузки выписок и лишней сверки.",
    badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
    logoSurfaceClassName: "border-emerald-200 bg-emerald-50",
    logoSrc: "/bank-logos/sber.png",
    logoAlt: "Логотип СберБизнеса",
    logoWidth: 96,
    logoHeight: 96,
    logoImageClassName: "h-14 w-14 mix-blend-multiply",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.2),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "alfa",
    oauthProvider: "alfa",
    name: "Альфа-Банк",
    description:
      "Подключите Альфа-Банк, и операции сами появятся в журнале. Без ручной загрузки выписок и лишней сверки.",
    badgeClassName: "border-rose-200 bg-rose-50 text-rose-700",
    logoSurfaceClassName: "border-rose-200 bg-rose-50",
    logoSrc: "/bank-logos/alfa.svg",
    logoAlt: "Логотип Альфа-Банка",
    logoWidth: 213,
    logoHeight: 75,
    logoImageClassName: "h-10 w-auto",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(244,63,94,0.17),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "vtb",
    oauthProvider: "vtb",
    name: "ВТБ",
    description:
      "Подключите ВТБ, и операции сами появятся в журнале. Без ручной загрузки выписок и лишней сверки.",
    badgeClassName: "border-blue-200 bg-blue-50 text-blue-700",
    logoSurfaceClassName: "border-blue-200 bg-blue-50",
    logoSrc: "/bank-logos/vtb.svg",
    logoAlt: "Логотип ВТБ",
    logoWidth: 219,
    logoHeight: 79,
    logoImageClassName: "h-10 w-auto",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.18),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "tochka",
    oauthProvider: "tochka",
    name: "Точка Банк",
    description:
      "Подключите Точку, и операции сами появятся в журнале. Без ручной загрузки выписок и лишней сверки.",
    badgeClassName: "border-lime-200 bg-lime-50 text-lime-700",
    logoSurfaceClassName: "border-lime-200 bg-lime-50",
    logoSrc: "/bank-logos/tochka.svg",
    logoAlt: "Логотип Точка Банка",
    logoWidth: 230,
    logoHeight: 89,
    logoImageClassName: "h-10 w-auto",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(132,204,22,0.18),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "zenmoney",
    oauthProvider: "zenmoney",
    name: "ДзенМани",
    description:
      "Подключите ДзенМани, и операции по счетам сами появятся в журнале. Все движение денег будет в одном месте.",
    badgeClassName: "border-rose-200 bg-rose-50 text-rose-700",
    logoSurfaceClassName: "border-rose-200 bg-rose-50",
    logoSrc: "/bank-logos/zenmoney.svg",
    logoAlt: "Логотип ДзенМани",
    logoWidth: 50,
    logoHeight: 50,
    logoImageClassName: "h-12 w-12 rounded-xl",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(236,67,61,0.16),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
];

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const createBankRecord = <T,>(value: T): Record<SupportedBankProvider, T> => ({
  tbank: value,
  modulbank: value,
  raiffeisen: value,
  "wb-bank": value,
  sber: value,
  alfa: value,
  tochka: value,
  vtb: value,
  zenmoney: value,
});

function formatDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10);
}

function createDefaultInitialImportFrom() {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - 1);

  return formatDateInputValue(date);
}

function parseDateInputValue(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function isFutureDateInputValue(value: string) {
  const date = parseDateInputValue(value);
  if (!date) {
    return false;
  }

  const today = parseDateInputValue(formatDateInputValue(new Date()));

  return Boolean(today && date > today);
}

function isSupportedBank(bank: BankConfig): bank is BankConfig & {
  oauthProvider: SupportedBankProvider;
} {
  return Boolean(bank.oauthProvider);
}

function isSupportedBankProvider(
  provider: string | null,
): provider is SupportedBankProvider {
  return (
    provider === "tbank" ||
    provider === "modulbank" ||
    provider === "raiffeisen" ||
    provider === "wb-bank" ||
    provider === "sber" ||
    provider === "alfa" ||
    provider === "tochka" ||
    provider === "vtb" ||
    provider === "zenmoney"
  );
}

const SUPPORTED_BANKS = BANKS.filter(isSupportedBank);

function isBankStatementSyncStatus(
  status: string | null,
): status is BankStatementSyncStatusValue {
  return (
    status === "queued" ||
    status === "running" ||
    status === "retrying" ||
    status === "succeeded" ||
    status === "failed"
  );
}

function parsePositiveInt(value: string | null) {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function clampPercent(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(value)));
}

function createStatementSyncJobPlaceholder({
  id,
  bankCode,
  status,
  estimatedSeconds,
  syncType = "initial",
}: {
  id: string;
  bankCode: SupportedBankProvider;
  status: BankStatementSyncStatusValue;
  estimatedSeconds?: number;
  syncType?: BankStatementSyncType;
}): BankStatementSyncJob {
  const now = new Date().toISOString();
  const isSucceeded = status === "succeeded";
  const isTerminal = isTerminalBankStatementSyncStatus(status);

  return {
    id,
    bankCode,
    syncType,
    status,
    from: "",
    to: "",
    processedUntil: null,
    progressPercent: isSucceeded ? 100 : 0,
    estimatedSeconds: estimatedSeconds ?? 0,
    estimatedRemainingSeconds: isTerminal ? 0 : (estimatedSeconds ?? null),
    accountsProcessed: 0,
    operationsLoaded: 0,
    attempts: 0,
    maxAttempts: 0,
    errorMessage: null,
    requestedAt: now,
    startedAt: null,
    completedAt: isTerminal ? now : null,
  };
}

function getBankLabel(provider: string | null) {
  return BANKS.find((bank) => bank.id === provider)?.name ?? "Банк";
}

function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return dateTimeFormatter.format(date);
}

function formatSyncDuration(seconds: number | null | undefined) {
  if (
    typeof seconds !== "number" ||
    !Number.isFinite(seconds) ||
    seconds <= 0
  ) {
    return "меньше минуты";
  }

  const minutes = Math.max(1, Math.ceil(seconds / 60));

  if (minutes < 60) {
    return `${minutes} мин.`;
  }

  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;

  return restMinutes > 0 ? `${hours} ч ${restMinutes} мин.` : `${hours} ч`;
}

function getStatementSyncStatusLabel(status: BankStatementSyncStatusValue) {
  return {
    queued: "В очереди",
    running: "Загрузка выписок",
    retrying: "Повторная попытка",
    succeeded: "Выписки загружены",
    failed: "Ошибка загрузки",
  }[status];
}

function getStatementSyncStatusDescription(job: BankStatementSyncJob) {
  if (job.status === "queued") {
    return "Backend поставил загрузку в очередь.";
  }

  if (job.status === "running") {
    return "Операции загружаются и скоро появятся в журнале.";
  }

  if (job.status === "retrying") {
    return "Предыдущая попытка не завершилась, идет повторная загрузка.";
  }

  if (job.status === "succeeded") {
    return "Операции и балансы обновлены по данным банка.";
  }

  return job.errorMessage || "Backend не смог загрузить выписки.";
}

function getStatusClasses(tone: StatusTone) {
  return {
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    rose: "border-rose-200 bg-rose-50 text-rose-700",
    slate: "border-slate-200 bg-slate-50 text-slate-600",
  }[tone];
}

function BankLogo({ bank }: { bank: BankConfig }) {
  if (bank.logoFallbackText) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center rounded-[16px] bg-white/70 px-3 text-center text-lg font-semibold tracking-tight text-cyan-700 shadow-[inset_0_0_0_1px_rgba(8,145,178,0.12)]",
          bank.logoFallbackClassName,
        )}
      >
        {bank.logoFallbackText}
      </div>
    );
  }

  return (
    <Image
      src={bank.logoSrc}
      alt={bank.logoAlt}
      width={bank.logoWidth}
      height={bank.logoHeight}
      className={cn(
        "mx-auto h-auto max-h-14 w-auto max-w-[82%] object-contain",
        bank.logoImageClassName,
      )}
      unoptimized
    />
  );
}

function StatusPill({
  activityLabel,
  isConnected,
  isExpired,
  hasError,
  isUpcoming,
  expiredLabel,
}: {
  activityLabel: string | null;
  isConnected: boolean;
  isExpired: boolean;
  hasError: boolean;
  isUpcoming: boolean;
  expiredLabel: string;
}) {
  const tone: StatusTone = isUpcoming
    ? "blue"
    : activityLabel
      ? "blue"
      : hasError
        ? "rose"
        : isExpired
          ? "rose"
          : isConnected
            ? "emerald"
            : "slate";
  const label = isUpcoming
    ? "Скоро"
    : activityLabel
      ? activityLabel
      : hasError
        ? "Ошибка подключения"
        : isExpired
          ? expiredLabel
          : isConnected
            ? "Подключено"
            : "Не подключено";

  return (
    <div
      className={cn(
        "inline-flex max-w-full shrink-0 items-center gap-2 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]",
        getStatusClasses(tone),
      )}
    >
      {activityLabel ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <span className="h-2 w-2 rounded-full bg-current" />
      )}
      <span className="min-w-0 break-words">{label}</span>
    </div>
  );
}

function BankDetailRow({
  icon,
  label,
  value,
  loading,
  monospace,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  loading?: boolean;
  monospace?: boolean;
}) {
  return (
    <div className="flex min-h-[58px] flex-col items-start justify-center gap-2 rounded-[16px] border border-slate-200 bg-white/90 px-3.5 py-3 shadow-[0_16px_36px_-32px_rgba(15,23,42,0.32)] sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-blue-600">
          {icon}
        </span>
        <span className="min-w-0 text-xs font-medium text-slate-500">
          {label}
        </span>
      </div>
      {loading ? (
        <div className="h-4 w-24 shrink-0 animate-pulse rounded-full bg-slate-200" />
      ) : (
        <div
          className={cn(
            "min-w-0 max-w-full break-words text-left text-sm font-semibold text-slate-900 sm:max-w-[58%] sm:text-right",
            monospace && "font-mono text-[13px]",
          )}
        >
          {value}
        </div>
      )}
    </div>
  );
}

function BankStatementSyncStatusPanel({
  job,
  error,
  isPolling,
  isRetrying,
  onRetry,
}: {
  job: BankStatementSyncJob | null;
  error: Error | null;
  isPolling: boolean;
  isRetrying: boolean;
  onRetry: () => void;
}) {
  if (!job && !error) {
    return null;
  }

  const progressPercent = clampPercent(job?.progressPercent);
  const isActive = job ? isActiveBankStatementSyncStatus(job.status) : false;
  const isFailed = job?.status === "failed";
  const isSucceeded = job?.status === "succeeded";
  const title = job
    ? getStatementSyncStatusLabel(job.status)
    : "Не удалось проверить загрузку выписок";
  const description = job
    ? getStatementSyncStatusDescription(job)
    : (error?.message ?? "Попробуйте обновить страницу позже.");

  return (
    <div
      className={cn(
        "rounded-[16px] border px-3.5 py-3 text-sm leading-5 shadow-[0_16px_36px_-32px_rgba(15,23,42,0.32)]",
        isFailed
          ? "border-rose-200 bg-rose-50 text-rose-800"
          : isSucceeded
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : "border-blue-200 bg-blue-50 text-blue-800",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/80">
          {isActive || isPolling || isRetrying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isSucceeded ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-slate-950">{title}</p>
            {job ? (
              <span className="rounded-full bg-white/85 px-2 py-0.5 text-xs font-semibold text-slate-700">
                {progressPercent}%
              </span>
            ) : null}
          </div>

          <p className="mt-1 text-xs leading-5 text-slate-600">{description}</p>

          {job ? (
            <>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-white/80"
                aria-label="Прогресс загрузки выписок"
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    isFailed
                      ? "bg-rose-500"
                      : isSucceeded
                        ? "bg-emerald-500"
                        : "bg-blue-500",
                  )}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="mt-3 grid gap-2 text-xs font-medium text-slate-700 sm:grid-cols-3">
                <span>Операций: {job.operationsLoaded}</span>
                <span>Счетов: {job.accountsProcessed}</span>
                <span>
                  {isActive
                    ? `Осталось: ${formatSyncDuration(job.estimatedRemainingSeconds ?? job.estimatedSeconds)}`
                    : `Завершено: ${formatDateTime(job.completedAt)}`}
                </span>
              </div>
            </>
          ) : null}

          {isFailed ? (
            <Button
              type="button"
              variant="outline"
              disabled={isRetrying}
              onClick={onRetry}
              className="mt-3 h-9 rounded-xl border-rose-200 bg-white px-3 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
            >
              <RefreshCw
                className={cn("mr-2 h-4 w-4", isRetrying && "animate-spin")}
              />
              {isRetrying ? "Повторяем загрузку..." : "Повторить загрузку"}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function BankIntegrationCard({
  bank,
  status,
  error,
  isLoading,
  isConnecting,
  isDisconnecting,
  isSyncing,
  statementSyncInitialJob,
  initialImportFrom,
  maxInitialImportFrom,
  onConnect,
  onInitialImportFromChange,
  onDisconnectClick,
  onSync,
  onStatementSyncFinished,
}: {
  bank: BankConfig;
  status: BankOAuthStatus | null;
  error: string | null;
  isLoading: boolean;
  isConnecting: boolean;
  isDisconnecting: boolean;
  isSyncing: boolean;
  statementSyncInitialJob: BankStatementSyncJob | null;
  initialImportFrom: string;
  maxInitialImportFrom: string;
  onConnect: (
    provider: SupportedBankProvider,
    initialImportFrom: string,
  ) => void;
  onInitialImportFromChange: (
    provider: SupportedBankProvider,
    value: string,
  ) => void;
  onDisconnectClick: (provider: SupportedBankProvider) => void;
  onSync: (provider: SupportedBankProvider) => void;
  onStatementSyncFinished: () => void;
}) {
  const isConnected = Boolean(status?.connected);
  const isExpired = Boolean(
    status?.accessTokenExpired || (status?.connected && !status.hasAccessToken),
  );
  const hasUsableAccess = Boolean(isConnected && !isExpired);
  const [retryStatementSyncJob, setRetryStatementSyncJob] =
    useState<BankStatementSyncJob | null>(null);
  const [isRetryingStatementSync, setIsRetryingStatementSync] = useState(false);
  const effectiveStatementSyncInitialJob = hasUsableAccess
    ? (retryStatementSyncJob ?? statementSyncInitialJob)
    : null;
  const shouldPollStatementSync = Boolean(
    bank.oauthProvider && hasUsableAccess,
  );
  const {
    status: statementSyncJob,
    error: statementSyncError,
    isPolling: isStatementSyncPolling,
    refresh: refreshStatementSync,
  } = useBankStatementSyncPolling(
    shouldPollStatementSync ? bank.oauthProvider : undefined,
    effectiveStatementSyncInitialJob,
  );
  const lastFinishedStatementSyncRef = useRef<string | null>(null);
  const visibleStatementSyncJob = hasUsableAccess ? statementSyncJob : null;
  const visibleStatementSyncError = hasUsableAccess ? statementSyncError : null;
  const isStatementSyncActive = Boolean(
    visibleStatementSyncJob &&
      isActiveBankStatementSyncStatus(visibleStatementSyncJob.status),
  );

  useEffect(() => {
    setRetryStatementSyncJob(null);
  }, [statementSyncInitialJob?.id]);

  useEffect(() => {
    if (isExpired) {
      setRetryStatementSyncJob(null);
    }
  }, [isExpired]);

  useEffect(() => {
    if (
      !hasUsableAccess ||
      !statementSyncJob ||
      !isTerminalBankStatementSyncStatus(statementSyncJob.status)
    ) {
      return;
    }

    const finishedKey = `${statementSyncJob.id}:${statementSyncJob.status}`;

    if (lastFinishedStatementSyncRef.current === finishedKey) {
      return;
    }

    lastFinishedStatementSyncRef.current = finishedKey;

    if (statementSyncJob.status === "succeeded") {
      toast.success("Выписки загружены", {
        id: `bank-statement-sync-${bank.id}`,
        description: `Загружено операций: ${statementSyncJob.operationsLoaded}.`,
      });
    } else {
      toast.error(
        statementSyncJob.errorMessage ||
          "Не удалось загрузить выписки. Попробуйте повторить загрузку.",
        { id: `bank-statement-sync-${bank.id}` },
      );
    }

    onStatementSyncFinished();
  }, [bank.id, hasUsableAccess, onStatementSyncFinished, statementSyncJob]);

  const handleRetryStatementSync = useCallback(async () => {
    if (!bank.oauthProvider || !hasUsableAccess || isRetryingStatementSync) {
      return;
    }

    setIsRetryingStatementSync(true);

    try {
      await enqueueBankStatementSync(bank.oauthProvider);
      setRetryStatementSyncJob(
        createStatementSyncJobPlaceholder({
          id: `manual-${bank.oauthProvider}-${Date.now()}`,
          bankCode: bank.oauthProvider,
          status: "queued",
          syncType: "manual",
        }),
      );
      refreshStatementSync();
      toast.info("Загрузка выписок поставлена в очередь", {
        id: `bank-statement-sync-${bank.id}`,
      });
    } catch (error) {
      toast.error(
        getRussianBankErrorMessage(
          error,
          "Не удалось повторить загрузку выписок.",
        ),
      );
    } finally {
      setIsRetryingStatementSync(false);
    }
  }, [
    bank.id,
    bank.oauthProvider,
    hasUsableAccess,
    isRetryingStatementSync,
    refreshStatementSync,
  ]);

  const activityLabel = isLoading
    ? "Загрузка статуса"
    : isConnecting
      ? "Подключение"
      : isDisconnecting
        ? "Отключение"
        : isSyncing
          ? "Загрузка операций"
          : isStatementSyncActive
            ? "Загрузка выписок"
            : null;
  const isBusy = Boolean(
    isLoading || isConnecting || isDisconnecting || isSyncing,
  );
  const canConnect = Boolean(bank.oauthProvider);
  const showInitialImportFrom = Boolean(canConnect && !hasUsableAccess);
  const expiredLabel = bank.expiredStatusLabel ?? "Требуется переподключение";
  const statusValue = !canConnect
    ? "Готовим подключение"
    : (activityLabel ??
      (error
        ? "Ошибка подключения"
        : isExpired
          ? expiredLabel
          : isConnected
            ? "Подключено"
            : "Не подключено"));
  const accessValue = !canConnect
    ? "После запуска API"
    : isExpired
      ? "Нужно переподключить"
      : status?.maskedAccessToken
        ? status.maskedAccessToken
        : status?.hasAccessToken
          ? "Доступ есть"
          : "После подключения";
  const refreshValue = !canConnect
    ? "В очереди"
    : status?.hasRefreshToken
      ? "Автопродление"
      : "Не настроено";

  return (
    <Card
      data-bank-provider={bank.id}
      className="group flex h-full min-h-[420px] flex-col overflow-hidden rounded-[20px] border border-slate-200 bg-white/95 shadow-[0_24px_70px_-52px_rgba(15,23,42,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_30px_80px_-52px_rgba(15,23,42,0.5)] sm:rounded-[24px]"
    >
      <div
        className={cn(
          "border-b border-slate-200 px-3.5 py-4 sm:px-4",
          bank.glowClassName,
        )}
      >
        <div
          className={cn(
            "flex h-16 min-w-0 items-center rounded-[20px] border p-2 shadow-[0_20px_45px_-34px_rgba(15,23,42,0.42)] sm:h-[72px] sm:rounded-[22px]",
            bank.logoSurfaceClassName,
          )}
        >
          <BankLogo bank={bank} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <Badge
            className={cn(
              "max-w-full rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.16em]",
              bank.badgeClassName,
            )}
          >
            Прямое подключение
          </Badge>

          <StatusPill
            activityLabel={activityLabel}
            isConnected={isConnected}
            isExpired={isExpired}
            hasError={Boolean(error)}
            isUpcoming={!canConnect}
            expiredLabel={expiredLabel}
          />
        </div>
        <h3 className="mt-3 break-words text-xl font-semibold tracking-tight text-slate-950">
          {bank.name}
        </h3>
        <p className="mt-2 min-h-[48px] text-sm leading-6 text-slate-600">
          {bank.description}
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-4 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(241,245,249,0.72))] p-4">
        {error ? (
          <div className="flex gap-3 rounded-[16px] border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm leading-5 text-rose-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {isExpired && !error ? (
          <div className="flex gap-3 rounded-[16px] border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-5 text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Токен доступа истёк. Переподключите банк, чтобы восстановить
              доступ.
            </span>
          </div>
        ) : null}

        <BankStatementSyncStatusPanel
          job={visibleStatementSyncJob}
          error={visibleStatementSyncError}
          isPolling={hasUsableAccess && isStatementSyncPolling}
          isRetrying={isRetryingStatementSync}
          onRetry={handleRetryStatementSync}
        />

        <div className="grid gap-2.5">
          <BankDetailRow
            icon={
              isConnected ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )
            }
            label="Статус"
            value={statusValue}
            loading={isLoading}
          />
          <BankDetailRow
            icon={<Fingerprint className="h-4 w-4" />}
            label="Доступ"
            value={accessValue}
            loading={isLoading}
            monospace={Boolean(status?.maskedAccessToken)}
          />
          <BankDetailRow
            icon={<ShieldCheck className="h-4 w-4" />}
            label="Продление"
            value={refreshValue}
            loading={isLoading}
          />
          {isConnected ? (
            <BankDetailRow
              icon={<Clock3 className="h-4 w-4" />}
              label="Подключён"
              value={formatDateTime(status?.connectedAt)}
              loading={isLoading}
            />
          ) : (
            <BankDetailRow
              icon={<Clock3 className="h-4 w-4" />}
              label="Обновление"
              value={
                canConnect ? formatDateTime(status?.updatedAt) : "После релиза"
              }
              loading={isLoading}
            />
          )}
          {isConnected && status?.expiresAt ? (
            <BankDetailRow
              icon={<Clock3 className="h-4 w-4" />}
              label="Действует до"
              value={formatDateTime(status.expiresAt)}
              loading={isLoading}
            />
          ) : null}
        </div>

        <div className="mt-auto grid gap-2.5">
          {showInitialImportFrom ? (
            <label className="grid gap-1.5 rounded-[16px] border border-slate-200 bg-white/90 px-3.5 py-3 shadow-[0_16px_36px_-32px_rgba(15,23,42,0.32)]">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <CalendarDays className="h-4 w-4 text-blue-600" />
                Дата начала загрузки
              </span>
              <input
                type="date"
                value={initialImportFrom}
                max={maxInitialImportFrom}
                disabled={isBusy}
                onChange={(event) => {
                  if (bank.oauthProvider) {
                    onInitialImportFromChange(
                      bank.oauthProvider,
                      event.target.value,
                    );
                  }
                }}
                className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
              />
            </label>
          ) : null}

          <Button
            type="button"
            onClick={() => {
              if (bank.oauthProvider) {
                onConnect(bank.oauthProvider, initialImportFrom);
              }
            }}
            disabled={!canConnect || isBusy}
            className="h-11 rounded-2xl px-4"
          >
            {isConnecting ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ExternalLink className="mr-2 h-4 w-4" />
            )}
            {canConnect
              ? isConnecting
                ? "Подключение…"
                : isExpired && bank.reconnectButtonLabel
                  ? bank.reconnectButtonLabel
                  : "Подключить"
              : "Скоро"}
          </Button>

          {bank.supportsManualSync && isConnected ? (
            <Button
              type="button"
              variant="outline"
              disabled={isBusy || isExpired}
              onClick={() => {
                if (bank.oauthProvider) {
                  onSync(bank.oauthProvider);
                }
              }}
              className="h-11 rounded-2xl border-fuchsia-200 px-4 text-fuchsia-700 hover:bg-fuchsia-50 hover:text-fuchsia-800"
            >
              <RefreshCw
                className={cn("mr-2 h-4 w-4", isSyncing && "animate-spin")}
              />
              {isSyncing ? "Загрузка операций…" : "Загрузить операции"}
            </Button>
          ) : null}

          {isConnected ? (
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => {
                if (bank.oauthProvider) {
                  onDisconnectClick(bank.oauthProvider);
                }
              }}
              className="h-11 rounded-2xl border-rose-200 px-4 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              {isDisconnecting ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Unplug className="mr-2 h-4 w-4" />
              )}
              Отключить
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

type ApiBankIntegrationProps = {
  onOAuthRedirect?: (authUrl: string) => void;
};

export default function ApiBankIntegration({
  onOAuthRedirect = (authUrl) => window.location.assign(authUrl),
}: ApiBankIntegrationProps = {}) {
  const router = useRouter();
  const [statuses, setStatuses] = useState<
    Record<SupportedBankProvider, BankOAuthStatus | null>
  >(createBankRecord<BankOAuthStatus | null>(null));
  const [errors, setErrors] = useState<
    Record<SupportedBankProvider, string | null>
  >(createBankRecord<string | null>(null));
  const [loading, setLoading] = useState<
    Record<SupportedBankProvider, boolean>
  >(createBankRecord(true));
  const [connectingProvider, setConnectingProvider] =
    useState<SupportedBankProvider | null>(null);
  const [disconnectingProvider, setDisconnectingProvider] =
    useState<SupportedBankProvider | null>(null);
  const [syncingProvider, setSyncingProvider] =
    useState<SupportedBankProvider | null>(null);
  const [statementSyncInitialJobs, setStatementSyncInitialJobs] = useState<
    Record<SupportedBankProvider, BankStatementSyncJob | null>
  >(createBankRecord<BankStatementSyncJob | null>(null));
  const [initialImportFromByProvider, setInitialImportFromByProvider] =
    useState<Record<SupportedBankProvider, string>>(() =>
      createBankRecord(createDefaultInitialImportFrom()),
    );
  const [disconnectProvider, setDisconnectProvider] =
    useState<SupportedBankProvider | null>(null);
  const handledOAuthReturnRef = useRef(false);
  const connectRequestsRef = useRef(new Set<SupportedBankProvider>());
  const disconnectRequestRef = useRef(false);
  const syncRequestRef = useRef(false);

  const disconnectBank = useMemo(
    () => BANKS.find((bank) => bank.id === disconnectProvider) ?? null,
    [disconnectProvider],
  );
  const maxInitialImportFrom = formatDateInputValue(new Date());

  const handleInitialImportFromChange = useCallback(
    (provider: SupportedBankProvider, value: string) => {
      setInitialImportFromByProvider((current) => ({
        ...current,
        [provider]: value,
      }));
    },
    [],
  );

  const loadBankStatus = useCallback(
    async (provider: SupportedBankProvider) => {
      setLoading((current) => ({ ...current, [provider]: true }));
      setErrors((current) => ({ ...current, [provider]: null }));

      try {
        const response = await getBankOAuthStatus(provider);
        const normalized = normalizeBankOAuthStatus(response);
        setStatuses((current) => ({ ...current, [provider]: normalized }));
      } catch (error) {
        const message = getRussianBankErrorMessage(
          error,
          `Не удалось проверить подключение: ${getBankLabel(provider)}`,
        );

        setErrors((current) => ({ ...current, [provider]: message }));
      } finally {
        setLoading((current) => ({ ...current, [provider]: false }));
      }
    },
    [],
  );

  const loadAllStatuses = useCallback(async () => {
    await Promise.all(
      SUPPORTED_BANKS.map((bank) => loadBankStatus(bank.oauthProvider)),
    );
  }, [loadBankStatus]);

  const handleStatementSyncFinished = useCallback(() => {
    void loadAllStatuses();
    router.refresh();
  }, [loadAllStatuses, router]);

  useEffect(() => {
    void loadAllStatuses();
  }, [loadAllStatuses]);

  useEffect(() => {
    if (handledOAuthReturnRef.current || typeof window === "undefined") {
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const oauthStatus = searchParams.get("status");
    const statementSyncJobId = searchParams.get("bankStatementSyncJobId");
    const statementSyncStatus = searchParams.get("bankStatementSyncStatus");
    const hasStatementSyncParams = Boolean(
      statementSyncJobId ||
        statementSyncStatus ||
        searchParams.has("bankStatementSyncEstimatedSeconds"),
    );

    if (!oauthStatus && !hasStatementSyncParams) {
      return;
    }

    handledOAuthReturnRef.current = true;

    const providerParam =
      searchParams.get("provider") || searchParams.get("bank");
    const bankName = getBankLabel(providerParam);
    const bank = BANKS.find((item) => item.id === providerParam);
    const statementSyncEstimatedSeconds = parsePositiveInt(
      searchParams.get("bankStatementSyncEstimatedSeconds"),
    );

    if (
      isSupportedBankProvider(providerParam) &&
      statementSyncJobId &&
      isBankStatementSyncStatus(statementSyncStatus)
    ) {
      setStatementSyncInitialJobs((current) => ({
        ...current,
        [providerParam]: createStatementSyncJobPlaceholder({
          id: statementSyncJobId,
          bankCode: providerParam,
          status: statementSyncStatus,
          estimatedSeconds: statementSyncEstimatedSeconds,
        }),
      }));
    }

    if (oauthStatus === "connected") {
      toast.success(bank?.connectedToast ?? `${bankName} подключен`);
      void loadAllStatuses();
    }

    if (oauthStatus === "error") {
      const message = getRussianBankErrorMessage(
        searchParams.get("message"),
        `Не удалось подключить ${bankName}`,
      );

      toast.error(message);

      if (isSupportedBankProvider(providerParam)) {
        setErrors((current) => ({ ...current, [providerParam]: message }));
      }

      void loadAllStatuses();
    }

    searchParams.delete("status");
    searchParams.delete("message");
    searchParams.delete("provider");
    searchParams.delete("bank");
    searchParams.delete("statementSync");
    searchParams.delete("syncJobId");
    searchParams.delete("syncEtaSeconds");
    searchParams.delete("bankStatementSyncJobId");
    searchParams.delete("bankStatementSyncStatus");
    searchParams.delete("bankStatementSyncEstimatedSeconds");

    const nextSearch = searchParams.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    router.replace(nextUrl, { scroll: false });
  }, [loadAllStatuses, router]);

  async function handleConnect(
    provider: SupportedBankProvider,
    initialImportFrom: string,
  ) {
    if (connectRequestsRef.current.has(provider)) {
      return;
    }

    if (!parseDateInputValue(initialImportFrom)) {
      const message = "Укажите дату начала загрузки из банка.";
      setErrors((current) => ({ ...current, [provider]: message }));
      toast.error(message);
      return;
    }

    if (isFutureDateInputValue(initialImportFrom)) {
      const message = "Дата начала загрузки из банка не может быть в будущем.";
      setErrors((current) => ({ ...current, [provider]: message }));
      toast.error(message);
      return;
    }

    connectRequestsRef.current.add(provider);
    setConnectingProvider(provider);
    setErrors((current) => ({ ...current, [provider]: null }));

    try {
      const payload = await connectBankOAuth(provider, initialImportFrom);
      const authUrl = getSafeOAuthRedirectUrl(payload.authUrl);

      if (!authUrl) {
        throw new Error(
          `Не удалось открыть страницу подключения ${getBankLabel(provider)}`,
        );
      }

      onOAuthRedirect(authUrl);
    } catch (error) {
      const message = getRussianBankErrorMessage(
        error,
        `Не удалось начать подключение ${getBankLabel(provider)}`,
      );

      setErrors((current) => ({ ...current, [provider]: message }));
      toast.error(message);
      setConnectingProvider(null);
      connectRequestsRef.current.delete(provider);
    }
  }

  async function handleDisconnect() {
    if (!disconnectProvider || disconnectRequestRef.current) {
      return;
    }

    const provider = disconnectProvider;
    disconnectRequestRef.current = true;
    setDisconnectingProvider(provider);
    setErrors((current) => ({ ...current, [provider]: null }));

    try {
      const result = await disconnectBankOAuth(provider);

      if (!result.success) {
        throw new Error(`Не удалось отключить ${getBankLabel(provider)}`);
      }

      setDisconnectProvider(null);
      toast.success(`${getBankLabel(provider)} отключен`);
      await loadBankStatus(provider);
    } catch (error) {
      const message = getRussianBankErrorMessage(
        error,
        `Не удалось отключить ${getBankLabel(provider)}`,
      );

      setErrors((current) => ({ ...current, [provider]: message }));
      toast.error(message);
    } finally {
      disconnectRequestRef.current = false;
      setDisconnectingProvider(null);
    }
  }

  async function handleSync(provider: SupportedBankProvider) {
    if (provider !== "wb-bank" || syncRequestRef.current) {
      return;
    }

    syncRequestRef.current = true;
    setSyncingProvider(provider);
    setErrors((current) => ({ ...current, [provider]: null }));

    try {
      const result = await syncWbBankOperations(createWbBankSyncRequest());
      toast.success(
        `Загружено операций: ${result.operationsLoaded}. Обработано счетов: ${result.accountsProcessed}.`,
      );
      await loadBankStatus(provider);
    } catch (error) {
      const message = getRussianBankErrorMessage(
        error,
        "Не удалось загрузить операции WB Банка.",
      );

      setErrors((current) => ({ ...current, [provider]: message }));
      toast.error(message);
    } finally {
      syncRequestRef.current = false;
      setSyncingProvider(null);
    }
  }

  return (
    <>
      <section>
        <div className="grid gap-4 md:grid-cols-2 min-[1180px]:grid-cols-3 min-[1536px]:gap-5">
          {BANKS.map((bank) => {
            const provider = bank.oauthProvider;

            return (
              <BankIntegrationCard
                key={bank.id}
                bank={bank}
                status={provider ? statuses[provider] : null}
                error={provider ? errors[provider] : null}
                isLoading={provider ? loading[provider] : false}
                isConnecting={
                  provider ? connectingProvider === provider : false
                }
                isDisconnecting={
                  provider ? disconnectingProvider === provider : false
                }
                isSyncing={provider ? syncingProvider === provider : false}
                statementSyncInitialJob={
                  provider ? statementSyncInitialJobs[provider] : null
                }
                initialImportFrom={
                  provider
                    ? initialImportFromByProvider[provider]
                    : maxInitialImportFrom
                }
                maxInitialImportFrom={maxInitialImportFrom}
                onConnect={handleConnect}
                onInitialImportFromChange={handleInitialImportFromChange}
                onDisconnectClick={setDisconnectProvider}
                onSync={handleSync}
                onStatementSyncFinished={handleStatementSyncFinished}
              />
            );
          })}
        </div>
      </section>

      <Dialog
        open={Boolean(disconnectBank)}
        onOpenChange={(open) => !open && setDisconnectProvider(null)}
      >
        <DialogContent className="gap-0 overflow-hidden rounded-[28px] border border-slate-200 bg-white p-0 shadow-[0_34px_110px_-54px_rgba(15,23,42,0.55)] sm:max-w-[520px]">
          <div className="border-b border-slate-200 bg-[linear-gradient(180deg,rgba(248,250,252,0.98),rgba(255,255,255,0.96))] px-5 pb-5 pt-6 sm:px-7">
            <div className="flex items-start gap-4 pr-7">
              <div
                className={cn(
                  "flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] border border-slate-200 bg-slate-50 p-2.5 shadow-[0_18px_38px_-30px_rgba(15,23,42,0.55)]",
                  disconnectBank?.logoSurfaceClassName,
                )}
              >
                {disconnectBank ? (
                  <BankLogo bank={disconnectBank} />
                ) : (
                  <Unplug aria-hidden className="h-7 w-7 text-slate-500" />
                )}
              </div>

              <DialogHeader className="min-w-0 flex-1 space-y-2 text-left">
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-700">
                  <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
                  Доступ будет отозван
                </div>
                <DialogTitle className="break-words text-[24px] font-bold leading-tight tracking-tight text-slate-950">
                  Отключить {disconnectBank?.name}?
                </DialogTitle>
                <DialogDescription className="max-w-[380px] text-sm leading-6 text-slate-600">
                  {disconnectBank?.disconnectDescription ?? (
                    <>
                      FinTandem перестанет получать выписки этого банка.
                      Подключить банк снова можно в любой момент.
                    </>
                  )}
                </DialogDescription>
              </DialogHeader>
            </div>
          </div>

          <div className="space-y-4 px-5 py-5 sm:px-7">
            <div className="grid gap-3">
              <div className="flex gap-3 rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-5 text-amber-900">
                <AlertTriangle
                  aria-hidden
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-semibold">Автозагрузка остановится</p>
                  <p className="mt-1 text-amber-800/85">
                    Новые операции и выписки перестанут обновляться по этому
                    подключению.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-5 text-slate-600">
                <ShieldCheck
                  aria-hidden
                  className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                />
                <span>
                  Данные, которые уже были загружены в журнал, останутся в
                  FinTandem.
                </span>
              </div>
            </div>

            <DialogFooter className="gap-3 pt-1 sm:grid sm:grid-cols-2 sm:space-x-0">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(disconnectingProvider)}
                  className="h-12 rounded-2xl border-slate-200 bg-white px-5 text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-950"
                >
                  Отмена
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="destructive"
                disabled={Boolean(disconnectingProvider)}
                onClick={handleDisconnect}
                className="h-12 rounded-2xl bg-rose-600 px-5 font-semibold text-white shadow-[0_18px_32px_-22px_rgba(225,29,72,0.95)] hover:bg-rose-700"
              >
                {disconnectingProvider ? (
                  <RefreshCw
                    aria-hidden
                    className="mr-2 h-4 w-4 animate-spin"
                  />
                ) : (
                  <Unplug aria-hidden className="mr-2 h-4 w-4" />
                )}
                Отключить
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
