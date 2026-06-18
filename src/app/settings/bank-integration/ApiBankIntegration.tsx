"use client";

import Image from "next/image";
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

type SupportedBankProvider =
  | "tbank"
  | "sber"
  | "alfa"
  | "tochka"
  | "vtb"
  | "zenmoney";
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
  logoSrc: string;
  logoAlt: string;
  logoWidth: number;
  logoHeight: number;
  logoImageClassName?: string;
  logoFallbackText?: string;
  glowClassName: string;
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
    badgeClassName: "border-cyan-200 bg-cyan-50 text-cyan-700",
    logoSurfaceClassName: "border-cyan-200 bg-cyan-50",
    logoSrc: "",
    logoAlt: "ДзенМани",
    logoWidth: 160,
    logoHeight: 80,
    logoFallbackText: "ДзенМани",
    glowClassName:
      "bg-[radial-gradient(circle_at_top_left,rgba(6,182,212,0.18),transparent_56%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.92))]",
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
  zenmoney: value,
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
    provider === "vtb" ||
    provider === "zenmoney"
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
  if (bank.logoFallbackText) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-[16px] bg-white/70 px-3 text-center text-lg font-semibold tracking-tight text-cyan-700 shadow-[inset_0_0_0_1px_rgba(8,145,178,0.12)]">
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

function getSafeOAuthRedirectUrl(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmedUrl = value.trim();

  if (!trimmedUrl) {
    return null;
  }

  try {
    const url = new URL(trimmedUrl);

    if (url.protocol !== "https:") {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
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
        "inline-flex max-w-full shrink-0 items-center gap-2 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]",
        getStatusClasses(tone),
      )}
    >
      {isLoading ? (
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
    <Card className="group flex h-full min-h-[420px] flex-col overflow-hidden rounded-[20px] border border-slate-200 bg-white/95 shadow-[0_24px_70px_-52px_rgba(15,23,42,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_30px_80px_-52px_rgba(15,23,42,0.5)] sm:rounded-[24px]">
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
        searchParams.get("message") || `Не удалось подключить ${bankName}`;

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
      const authUrl = getSafeOAuthRedirectUrl(payload.authUrl);

      if (!authUrl) {
        throw new Error(
          `Не удалось открыть страницу подключения ${getBankLabel(provider)}`,
        );
      }

      window.location.assign(authUrl);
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
              Подключите банк или ДзенМани один раз, а дальше операции будут
              подтягиваться в журнал автоматически. Вы видите движение денег в
              одном месте и не тратите время на ручную загрузку выписок.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={loadAllStatuses}
            disabled={Object.values(loading).some(Boolean)}
            className="h-11 w-full rounded-2xl border-slate-200 px-5 text-slate-600 sm:w-auto"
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
