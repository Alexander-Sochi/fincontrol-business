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

type BankProvider = "tbank" | "sber" | "alfa";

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
  name: string;
  logo: string;
  description: string;
  badgeClassName: string;
  logoClassName: string;
};

const BANKS: BankConfig[] = [
  {
    id: "tbank",
    name: "Т-Банк",
    logo: "Т",
    description: "Подключение выписок Т-Банка к журналу операций.",
    badgeClassName: "border-amber-200 bg-amber-50 text-amber-700",
    logoClassName: "bg-[#ffdd2d] text-black",
  },
  {
    id: "sber",
    name: "СберБизнес",
    logo: "С",
    description: "Автоматическая загрузка операций из СберБизнеса.",
    badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
    logoClassName: "bg-emerald-600 text-white",
  },
  {
    id: "alfa",
    name: "Альфа-Банк",
    logo: "А",
    description: "Получение банковских операций из Альфа-Банка.",
    badgeClassName: "border-rose-200 bg-rose-50 text-rose-700",
    logoClassName: "bg-rose-600 text-white",
  },
];

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const createBankRecord = <T,>(value: T): Record<BankProvider, T> => ({
  tbank: value,
  sber: value,
  alfa: value,
});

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

function StatusPill({
  isLoading,
  isConnected,
  hasError,
}: {
  isLoading: boolean;
  isConnected: boolean;
  hasError: boolean;
}) {
  const tone: StatusTone = isLoading
    ? "blue"
    : hasError
      ? "rose"
      : isConnected
        ? "emerald"
        : "slate";
  const label = isLoading
    ? "Проверяем"
    : hasError
      ? "Ошибка подключения"
      : isConnected
        ? "Подключено"
        : "Не подключено";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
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

function InfoTile({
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
    <div className="min-w-0 rounded-[18px] border border-slate-200 bg-white/90 p-3 shadow-[0_18px_42px_-36px_rgba(15,23,42,0.32)]">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
        <span className="text-blue-600">{icon}</span>
        <span className="min-w-0 truncate">{label}</span>
      </div>

      {loading ? (
        <div className="mt-3 h-5 w-2/3 animate-pulse rounded-full bg-slate-200" />
      ) : (
        <div
          className={cn(
            "mt-2 min-w-0 break-words text-sm font-semibold text-slate-900",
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
  onConnect: (provider: BankProvider) => void;
  onDisconnectClick: (provider: BankProvider) => void;
}) {
  const isConnected = Boolean(status?.connected);
  const isBusy = isLoading || isConnecting || isDisconnecting;

  return (
    <Card className="overflow-hidden rounded-[28px] border border-slate-200 bg-white/95 shadow-[0_28px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
      <div className="border-b border-slate-200 bg-[linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-5 py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div
              className={cn(
                "flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] text-lg font-black shadow-[0_20px_40px_-24px_rgba(15,23,42,0.4)]",
                bank.logoClassName,
              )}
            >
              {bank.logo}
            </div>

            <div className="min-w-0">
              <Badge
                className={cn(
                  "rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.18em]",
                  bank.badgeClassName,
                )}
              >
                Прямое подключение
              </Badge>
              <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
                {bank.name}
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                {bank.description}
              </p>
            </div>
          </div>

          <StatusPill
            isLoading={isLoading}
            isConnected={isConnected}
            hasError={Boolean(error)}
          />
        </div>
      </div>

      <div className="grid gap-5 bg-[linear-gradient(180deg,rgba(248,250,252,0.9),rgba(241,245,249,0.64))] p-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-4">
          {error ? (
            <div className="flex gap-3 rounded-[18px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <InfoTile
              icon={
                isConnected ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )
              }
              label="Статус"
              value={
                error
                  ? "Ошибка подключения"
                  : isConnected
                    ? "Подключено"
                    : "Не подключено"
              }
              loading={isLoading}
            />
            <InfoTile
              icon={<Fingerprint className="h-4 w-4" />}
              label="Доступ"
              value={status?.maskedAccessToken || "—"}
              loading={isLoading}
              monospace={Boolean(status?.maskedAccessToken)}
            />
            <InfoTile
              icon={<ShieldCheck className="h-4 w-4" />}
              label="Продление"
              value={status?.hasRefreshToken ? "Доступно" : "Нет"}
              loading={isLoading}
            />
            <InfoTile
              icon={<Clock3 className="h-4 w-4" />}
              label="Подключено"
              value={formatDateTime(status?.connectedAt)}
              loading={isLoading}
            />
            <InfoTile
              icon={<Clock3 className="h-4 w-4" />}
              label="Действует до"
              value={formatDateTime(status?.expiresAt)}
              loading={isLoading}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row lg:w-44 lg:flex-col">
          <Button
            type="button"
            onClick={() => onConnect(bank.id)}
            disabled={isBusy}
            className="h-11 rounded-2xl px-5"
          >
            {isConnecting ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ExternalLink className="mr-2 h-4 w-4" />
            )}
            Подключить
          </Button>

          {isConnected ? (
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => onDisconnectClick(bank.id)}
              className="h-11 rounded-2xl border-rose-200 px-5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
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
    Record<BankProvider, BankOAuthStatus | null>
  >(createBankRecord<BankOAuthStatus | null>(null));
  const [errors, setErrors] = useState<Record<BankProvider, string | null>>(
    createBankRecord<string | null>(null),
  );
  const [loading, setLoading] = useState<Record<BankProvider, boolean>>(
    createBankRecord(true),
  );
  const [connectingProvider, setConnectingProvider] =
    useState<BankProvider | null>(null);
  const [disconnectingProvider, setDisconnectingProvider] =
    useState<BankProvider | null>(null);
  const [disconnectProvider, setDisconnectProvider] =
    useState<BankProvider | null>(null);
  const handledOAuthReturnRef = useRef(false);

  const disconnectBank = useMemo(
    () => BANKS.find((bank) => bank.id === disconnectProvider) ?? null,
    [disconnectProvider],
  );

  const loadBankStatus = useCallback(async (provider: BankProvider) => {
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
  }, []);

  const loadAllStatuses = useCallback(async () => {
    await Promise.all(BANKS.map((bank) => loadBankStatus(bank.id)));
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

      if (
        providerParam === "tbank" ||
        providerParam === "sber" ||
        providerParam === "alfa"
      ) {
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

  async function handleConnect(provider: BankProvider) {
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

        <div className="grid gap-4">
          {BANKS.map((bank) => (
            <BankIntegrationCard
              key={bank.id}
              bank={bank}
              status={statuses[bank.id]}
              error={errors[bank.id]}
              isLoading={loading[bank.id]}
              isConnecting={connectingProvider === bank.id}
              isDisconnecting={disconnectingProvider === bank.id}
              onConnect={handleConnect}
              onDisconnectClick={setDisconnectProvider}
            />
          ))}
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
