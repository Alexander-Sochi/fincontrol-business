"use client";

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
import { cn } from "@/lib/utils";

type SupportedBankProvider = "tbank" | "sber" | "alfa" | "tochka" | "vtb";
type BankProvider = SupportedBankProvider;

type BankOAuthStatus = {
  connected: boolean;
  useSandbox: boolean;
  hasAccessToken: boolean;
  hasRefreshToken: boolean;
  accessTokenExpired: boolean;
  connectionSource: string | null;
  maskedAccessToken: string | null;
  connectedAt: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
};

type StatusTone = "emerald" | "blue" | "rose" | "slate";

type BankConfig = {
  id: BankProvider;
  oauthProvider?: SupportedBankProvider;
  name: string;
  description: string;
  badgeClassName: string;
  logoSurfaceClassName: string;
  glowClassName: string;
};

const BANKS: BankConfig[] = [
  {
    id: "tbank",
    oauthProvider: "tbank",
    name: "Т-Банк",
    description:
      "Расчетные счета, выписки и платежи Т-Банка в журнале операций.",
    badgeClassName: "border-amber-200 bg-amber-50 text-amber-700",
    logoSurfaceClassName: "border-amber-200 bg-[#ffdd2d]",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(255,221,45,0.32),transparent_54%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "sber",
    oauthProvider: "sber",
    name: "СберБизнес",
    description:
      "Автоматическая синхронизация операций и остатков из СберБизнеса.",
    badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
    logoSurfaceClassName: "border-emerald-200 bg-emerald-50",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.2),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "alfa",
    oauthProvider: "alfa",
    name: "Альфа-Банк",
    description:
      "Поступления, списания и комиссии Альфа-Банка без ручной загрузки.",
    badgeClassName: "border-rose-200 bg-rose-50 text-rose-700",
    logoSurfaceClassName: "border-rose-200 bg-rose-50",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(244,63,94,0.17),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "vtb",
    oauthProvider: "vtb",
    name: "ВТБ",
    description: "Выписки и движение средств по счетам ВТБ в едином контуре.",
    badgeClassName: "border-blue-200 bg-blue-50 text-blue-700",
    logoSurfaceClassName: "border-blue-200 bg-blue-50",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.18),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
  },
  {
    id: "tochka",
    oauthProvider: "tochka",
    name: "Точка Банк",
    description: "Регулярная загрузка операций из Точки для контроля ДДС.",
    badgeClassName: "border-lime-200 bg-lime-50 text-lime-700",
    logoSurfaceClassName: "border-slate-800 bg-slate-950",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(132,204,22,0.18),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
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
  sber: value,
  alfa: value,
  tochka: value,
  vtb: value,
});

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
    provider === "sber" ||
    provider === "alfa" ||
    provider === "tochka" ||
    provider === "vtb"
  );
}

const SUPPORTED_BANKS = BANKS.filter(isSupportedBank);

function getBankLabel(provider: string | null) {
  return BANKS.find((bank) => bank.id === provider)?.name ?? "Банк";
}

function normalizeOAuthStatus(payload: unknown): BankOAuthStatus | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Partial<BankOAuthStatus>;

  return {
    connected: Boolean(data.connected),
    useSandbox: Boolean(data.useSandbox),
    hasAccessToken: Boolean(data.hasAccessToken),
    hasRefreshToken: Boolean(data.hasRefreshToken),
    accessTokenExpired: Boolean(data.accessTokenExpired),
    connectionSource:
      typeof data.connectionSource === "string" ? data.connectionSource : null,
    maskedAccessToken:
      typeof data.maskedAccessToken === "string"
        ? data.maskedAccessToken
        : null,
    connectedAt: typeof data.connectedAt === "string" ? data.connectedAt : null,
    expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : null,
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : null,
  };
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

async function readErrorMessage(response: Response, fallback: string) {
  try {
    const data = await response.json();

    if (data && typeof data === "object") {
      const payload = data as { error?: unknown; message?: unknown };

      if (typeof payload.error === "string" && payload.error.trim()) {
        return payload.error;
      }

      if (typeof payload.message === "string" && payload.message.trim()) {
        return payload.message;
      }
    }
  } catch {
    return fallback;
  }

  return fallback;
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
  const label = `${bank.name} logo`;

  if (bank.id === "tbank") {
    return (
      <svg
        role="img"
        aria-label={label}
        viewBox="0 0 168 52"
        className="h-12 w-full"
      >
        <rect width="168" height="52" rx="15" fill="#ffdd2d" />
        <path d="M29 15h36v8H52v17H42V23H29v-8Z" fill="#111827" />
        <text
          x="76"
          y="33"
          fill="#111827"
          fontFamily="Arial, sans-serif"
          fontSize="17"
          fontWeight="800"
        >
          Т-Банк
        </text>
      </svg>
    );
  }

  if (bank.id === "sber") {
    return (
      <svg
        role="img"
        aria-label={label}
        viewBox="0 0 168 52"
        className="h-12 w-full"
      >
        <circle cx="30" cy="26" r="17" fill="#21A038" />
        <path
          d="M21 25.5 27.4 32 41 18"
          fill="none"
          stroke="#fff"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4"
        />
        <text
          x="55"
          y="31"
          fill="#107F38"
          fontFamily="Arial, sans-serif"
          fontSize="17"
          fontWeight="800"
        >
          Сбер
        </text>
        <text
          x="55"
          y="43"
          fill="#38A169"
          fontFamily="Arial, sans-serif"
          fontSize="9"
          fontWeight="700"
          letterSpacing="1.6"
        >
          БИЗНЕС
        </text>
      </svg>
    );
  }

  if (bank.id === "alfa") {
    return (
      <svg
        role="img"
        aria-label={label}
        viewBox="0 0 168 52"
        className="h-12 w-full"
      >
        <rect x="13" y="11" width="31" height="30" rx="9" fill="#EF3124" />
        <path
          d="M28.5 17 38 36h-7.2l-1.3-3.5h-8L20.1 36H13l9.5-19h6Zm-4.9 10.4h3.8l-1.9-5.2-1.9 5.2Z"
          fill="#fff"
        />
        <text
          x="57"
          y="33"
          fill="#EF3124"
          fontFamily="Arial, sans-serif"
          fontSize="18"
          fontWeight="900"
        >
          Альфа
        </text>
      </svg>
    );
  }

  if (bank.id === "vtb") {
    return (
      <svg
        role="img"
        aria-label={label}
        viewBox="0 0 168 52"
        className="h-12 w-full"
      >
        <rect x="14" y="15" width="11" height="11" rx="2" fill="#0A46A0" />
        <rect x="28" y="15" width="11" height="11" rx="2" fill="#1D5FD1" />
        <rect x="42" y="15" width="11" height="11" rx="2" fill="#4F8DF7" />
        <text
          x="65"
          y="34"
          fill="#0A46A0"
          fontFamily="Arial, sans-serif"
          fontSize="24"
          fontWeight="900"
          letterSpacing="1"
        >
          ВТБ
        </text>
      </svg>
    );
  }

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 168 52"
      className="h-12 w-full"
    >
      <rect width="168" height="52" rx="15" fill="#0F172A" />
      <circle cx="30" cy="26" r="9" fill="#A3E635" />
      <text
        x="52"
        y="33"
        fill="#fff"
        fontFamily="Arial, sans-serif"
        fontSize="20"
        fontWeight="800"
      >
        Точка
      </text>
    </svg>
  );
}

function StatusPill({
  isLoading,
  isConnected,
  isExpired,
  hasError,
  isUpcoming,
}: {
  isLoading: boolean;
  isConnected: boolean;
  isExpired: boolean;
  hasError: boolean;
  isUpcoming: boolean;
}) {
  const tone: StatusTone = isUpcoming
    ? "blue"
    : isLoading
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
    : isLoading
      ? "Проверяем"
      : hasError
        ? "Ошибка подключения"
        : isExpired
          ? "Токен истек"
          : isConnected
            ? "Подключено"
            : "Не подключено";

  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]",
        getStatusClasses(tone),
      )}
    >
      {isLoading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <span className="h-2 w-2 rounded-full bg-current" />
      )}
      {label}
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
    <div className="flex min-h-[58px] items-center justify-between gap-3 rounded-[16px] border border-slate-200 bg-white/90 px-3.5 py-3 shadow-[0_16px_36px_-32px_rgba(15,23,42,0.32)]">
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
            "min-w-0 max-w-[54%] break-words text-right text-sm font-semibold text-slate-900",
            monospace && "font-mono text-[13px]",
          )}
        >
          {value}
        </div>
      )}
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
  onConnect,
  onDisconnectClick,
}: {
  bank: BankConfig;
  status: BankOAuthStatus | null;
  error: string | null;
  isLoading: boolean;
  isConnecting: boolean;
  isDisconnecting: boolean;
  onConnect: (provider: SupportedBankProvider) => void;
  onDisconnectClick: (provider: SupportedBankProvider) => void;
}) {
  const isConnected = Boolean(status?.connected);
  const isExpired = Boolean(status?.accessTokenExpired);
  const isBusy = isLoading || isConnecting || isDisconnecting;
  const canConnect = Boolean(bank.oauthProvider);
  const statusValue = !canConnect
    ? "Готовим подключение"
    : error
      ? "Ошибка подключения"
      : isExpired
        ? "Токен истек"
        : isConnected
          ? "Подключено"
          : "Не подключено";
  const accessValue = !canConnect
    ? "После запуска API"
    : isExpired
      ? "Нужно обновить"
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
    <Card className="group flex h-full min-h-[420px] flex-col overflow-hidden rounded-[24px] border border-slate-200 bg-white/95 shadow-[0_24px_70px_-52px_rgba(15,23,42,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_30px_80px_-52px_rgba(15,23,42,0.5)]">
      <div
        className={cn(
          "border-b border-slate-200 px-4 py-4",
          bank.glowClassName,
        )}
      >
        <div
          className={cn(
            "flex h-16 min-w-0 items-center rounded-[20px] border p-2 shadow-[0_20px_45px_-34px_rgba(15,23,42,0.42)]",
            bank.logoSurfaceClassName,
          )}
        >
          <BankLogo bank={bank} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <Badge
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.16em]",
              bank.badgeClassName,
            )}
          >
            Прямое подключение
          </Badge>

          <StatusPill
            isLoading={isLoading}
            isConnected={isConnected}
            isExpired={isExpired}
            hasError={Boolean(error)}
            isUpcoming={!canConnect}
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
          <BankDetailRow
            icon={<Clock3 className="h-4 w-4" />}
            label={isConnected ? "Действует до" : "Обновление"}
            value={
              isConnected
                ? formatDateTime(status?.expiresAt)
                : canConnect
                  ? formatDateTime(status?.updatedAt)
                  : "После релиза"
            }
            loading={isLoading}
          />
        </div>

        <div className="mt-auto grid gap-2.5">
          <Button
            type="button"
            onClick={() => {
              if (bank.oauthProvider) {
                onConnect(bank.oauthProvider);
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
            {canConnect ? "Подключить" : "Скоро"}
          </Button>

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

export default function ApiBankIntegration() {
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
  const [disconnectProvider, setDisconnectProvider] =
    useState<SupportedBankProvider | null>(null);
  const handledOAuthReturnRef = useRef(false);

  const disconnectBank = useMemo(
    () => BANKS.find((bank) => bank.id === disconnectProvider) ?? null,
    [disconnectProvider],
  );

  const loadBankStatus = useCallback(
    async (provider: SupportedBankProvider) => {
      setLoading((current) => ({ ...current, [provider]: true }));

      try {
        const response = await fetch(`/api/bank-oauth/${provider}/status`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(
            await readErrorMessage(
              response,
              `Не удалось получить статус ${getBankLabel(provider)}`,
            ),
          );
        }

        const normalized = normalizeOAuthStatus(await response.json());
        setStatuses((current) => ({ ...current, [provider]: normalized }));
        setErrors((current) => ({ ...current, [provider]: null }));
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : `Не удалось получить статус ${getBankLabel(provider)}`;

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

  useEffect(() => {
    void loadAllStatuses();
  }, [loadAllStatuses]);

  useEffect(() => {
    if (handledOAuthReturnRef.current || typeof window === "undefined") {
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const oauthStatus = searchParams.get("status");

    if (!oauthStatus) {
      return;
    }

    handledOAuthReturnRef.current = true;

    const providerParam =
      searchParams.get("provider") || searchParams.get("bank");
    const bankName = getBankLabel(providerParam);

    if (oauthStatus === "connected") {
      toast.success(`${bankName} подключен`);
      void loadAllStatuses();
    }

    if (oauthStatus === "error") {
      const message =
        searchParams.get("message") || "Не удалось подключить банк";

      toast.error("Ошибка подключения банка", {
        description: message,
      });

      if (isSupportedBankProvider(providerParam)) {
        setErrors((current) => ({ ...current, [providerParam]: message }));
      }

      void loadAllStatuses();
    }

    searchParams.delete("status");
    searchParams.delete("message");
    searchParams.delete("provider");
    searchParams.delete("bank");

    const nextSearch = searchParams.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, [loadAllStatuses]);

  async function handleConnect(provider: SupportedBankProvider) {
    setConnectingProvider(provider);
    setErrors((current) => ({ ...current, [provider]: null }));

    try {
      const response = await fetch(`/api/bank-oauth/${provider}/connect`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            `Не удалось начать подключение ${getBankLabel(provider)}`,
          ),
        );
      }

      const payload = (await response.json()) as { authUrl?: unknown };
      const authUrl =
        typeof payload.authUrl === "string" ? payload.authUrl : null;

      if (!authUrl) {
        throw new Error(
          `Не удалось открыть страницу подключения ${getBankLabel(provider)}`,
        );
      }

      window.location.href = authUrl;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : `Не удалось начать подключение ${getBankLabel(provider)}`;

      setErrors((current) => ({ ...current, [provider]: message }));
      toast.error(message);
      setConnectingProvider(null);
    }
  }

  async function handleDisconnect() {
    if (!disconnectProvider) {
      return;
    }

    const provider = disconnectProvider;
    setDisconnectingProvider(provider);
    setErrors((current) => ({ ...current, [provider]: null }));

    try {
      const response = await fetch(`/api/bank-oauth/${provider}/disconnect`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            `Не удалось отключить ${getBankLabel(provider)}`,
          ),
        );
      }

      setDisconnectProvider(null);
      toast.success(`${getBankLabel(provider)} отключен`);
      await loadBankStatus(provider);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : `Не удалось отключить ${getBankLabel(provider)}`;

      setErrors((current) => ({ ...current, [provider]: message }));
      toast.error(message);
    } finally {
      setDisconnectingProvider(null);
    }
  }

  return (
    <>
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="lg:pl-4 xl:pl-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
              Банки
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              Подключения для выписок
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Подключите нужные банки один раз. Журнал операций будет получать
              выписки за выбранный период и показывать результат по каждому
              банку отдельно.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={loadAllStatuses}
            disabled={Object.values(loading).some(Boolean)}
            className="h-11 rounded-2xl border-slate-200 px-5 text-slate-600"
          >
            <RefreshCw
              className={cn(
                "mr-2 h-4 w-4",
                Object.values(loading).some(Boolean) && "animate-spin",
              )}
            />
            Обновить статусы
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
                onConnect={handleConnect}
                onDisconnectClick={setDisconnectProvider}
              />
            );
          })}
        </div>
      </section>

      <Dialog
        open={Boolean(disconnectBank)}
        onOpenChange={(open) => !open && setDisconnectProvider(null)}
      >
        <DialogContent className="rounded-[24px] border-slate-200 bg-white p-0 shadow-[0_30px_90px_-50px_rgba(15,23,42,0.45)] sm:max-w-md">
          <div className="border-b border-slate-200 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-xl text-slate-950">
                Отключить {disconnectBank?.name}?
              </DialogTitle>
              <DialogDescription className="pt-2 leading-6 text-slate-600">
                FinTandem перестанет получать выписки этого банка. Подключить
                банк снова можно в любой момент.
              </DialogDescription>
            </DialogHeader>
          </div>

          <DialogFooter className="gap-3 px-6 py-5 sm:space-x-0">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={Boolean(disconnectingProvider)}
                className="h-11 rounded-2xl border-slate-200 px-5"
              >
                Отмена
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={Boolean(disconnectingProvider)}
              onClick={handleDisconnect}
              className="h-11 rounded-2xl px-5"
            >
              {disconnectingProvider ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Unplug className="mr-2 h-4 w-4" />
              )}
              Отключить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
