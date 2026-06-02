"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ExternalLink,
  KeyRound,
  Link2,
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

type TBankOAuthStatus = {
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

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function normalizeOAuthStatus(payload: unknown): TBankOAuthStatus | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Partial<TBankOAuthStatus>;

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
    <div className="min-w-0 rounded-[22px] border border-slate-200 bg-white/90 p-4 shadow-[0_18px_42px_-36px_rgba(15,23,42,0.32)]">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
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

export default function ApiBankIntegration() {
  const [status, setStatus] = useState<TBankOAuthStatus | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [disconnectDialogOpen, setDisconnectDialogOpen] = useState(false);
  const handledOAuthReturnRef = useRef(false);

  const isConnected = Boolean(status?.connected);
  const isBusy = isLoading || isConnecting || isDisconnecting;
  const hasConnectionError = Boolean(connectionError);

  const loadStatus = useCallback(async () => {
    setIsLoading(true);

    try {
      const response = await fetch("/api/tbank-oauth/status", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось получить статус подключения Т-Банка",
          ),
        );
      }

      const normalized = normalizeOAuthStatus(await response.json());
      setStatus(normalized);

      if (normalized?.connected) {
        setConnectionError(null);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Не удалось получить статус подключения Т-Банка";

      setConnectionError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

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

    if (oauthStatus === "connected") {
      toast.success("Т-Банк подключен");
      setConnectionError(null);
      void loadStatus();
    }

    if (oauthStatus === "error") {
      const message =
        searchParams.get("message") || "Не удалось подключить Т-Банк";

      setConnectionError(message);
      toast.error("Ошибка подключения Т-Банка", {
        description: message,
      });
      void loadStatus();
    }

    searchParams.delete("status");
    searchParams.delete("message");

    const nextSearch = searchParams.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, [loadStatus]);

  async function handleConnect() {
    setIsConnecting(true);
    setConnectionError(null);

    try {
      const response = await fetch("/api/tbank-oauth/connect", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось начать подключение Т-Банка",
          ),
        );
      }

      const payload = (await response.json()) as { authUrl?: unknown };
      const authUrl =
        typeof payload.authUrl === "string" ? payload.authUrl : null;

      if (!authUrl) {
        throw new Error("Backend не вернул ссылку авторизации Т-Банка");
      }

      window.location.href = authUrl;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Не удалось начать подключение Т-Банка";

      setConnectionError(message);
      toast.error(message);
      setIsConnecting(false);
    }
  }

  async function handleDisconnect() {
    setIsDisconnecting(true);
    setConnectionError(null);

    try {
      const response = await fetch("/api/tbank-oauth/disconnect", {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(response, "Не удалось отключить Т-Банк"),
        );
      }

      setDisconnectDialogOpen(false);
      toast.success("Т-Банк отключен");
      await loadStatus();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Не удалось отключить Т-Банк";

      setConnectionError(message);
      toast.error(message);
    } finally {
      setIsDisconnecting(false);
    }
  }

  return (
    <>
      <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
        <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.2),_transparent_54%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] bg-[#ffdd2d] text-lg font-black text-black shadow-[0_20px_40px_-24px_rgba(15,23,42,0.4)]">
                Т
              </div>

              <div className="max-w-2xl">
                <Badge className="rounded-full border-amber-200 bg-amber-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-amber-700">
                  OAuth / T-Business ID
                </Badge>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  Т-Банк
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Подключите Т-Банк через защищенную авторизацию. Access token и
                  refresh token сохраняются только на backend и не попадают в
                  браузер.
                </p>
              </div>
            </div>

            <StatusPill
              isLoading={isLoading}
              isConnected={isConnected}
              hasError={hasConnectionError}
            />
          </div>
        </div>

        <div className="grid gap-6 bg-[linear-gradient(180deg,rgba(248,250,252,0.9),rgba(241,245,249,0.64))] p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)]">
          <div className="rounded-[28px] border border-white/80 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-base font-semibold text-slate-950">
                  Подключение через T-Business ID
                </div>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Нажмите кнопку подключения, авторизуйтесь на стороне Т-Банка,
                  затем вернитесь в FinTandem. Ссылку авторизации формирует
                  backend.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Без хранения токенов
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {connectionError ? (
                <div className="flex gap-3 rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{connectionError}</span>
                </div>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button
                  type="button"
                  onClick={handleConnect}
                  disabled={isBusy}
                  className="h-11 rounded-2xl px-5"
                >
                  {isConnecting ? (
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ExternalLink className="mr-2 h-4 w-4" />
                  )}
                  Подключить Т-Банк
                </Button>

                {isConnected ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => setDisconnectDialogOpen(true)}
                    className="h-11 rounded-2xl border-rose-200 px-5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Unplug className="mr-2 h-4 w-4" />
                    Отключить
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-4">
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
                hasConnectionError
                  ? "Ошибка подключения"
                  : isConnected
                    ? "Подключено"
                    : "Не подключено"
              }
              loading={isLoading}
            />
            <InfoTile
              icon={<Link2 className="h-4 w-4" />}
              label="Источник"
              value={status?.connectionSource || "—"}
              loading={isLoading}
            />
            <InfoTile
              icon={<KeyRound className="h-4 w-4" />}
              label="Токен"
              value={status?.maskedAccessToken || "Хранится на backend"}
              loading={isLoading}
              monospace={Boolean(status?.maskedAccessToken)}
            />
            <InfoTile
              icon={<Clock3 className="h-4 w-4" />}
              label="Подключено"
              value={formatDateTime(status?.connectedAt)}
              loading={isLoading}
            />
            <InfoTile
              icon={<Clock3 className="h-4 w-4" />}
              label="Истекает"
              value={formatDateTime(status?.expiresAt)}
              loading={isLoading}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-200 bg-white px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-xs leading-5 text-slate-500">
            Журнал операций продолжает загружаться через SyncAndGetDate.
            Отдельную синхронизацию выписок на фронте запускать не нужно.
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={loadStatus}
            disabled={isBusy}
            className="h-11 rounded-2xl border-slate-200 px-5 text-slate-600"
          >
            {isLoading ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Обновить статус
          </Button>
        </div>
      </Card>

      <Dialog
        open={disconnectDialogOpen}
        onOpenChange={setDisconnectDialogOpen}
      >
        <DialogContent className="rounded-[24px] border-slate-200 bg-white p-0 shadow-[0_30px_90px_-50px_rgba(15,23,42,0.45)] sm:max-w-md">
          <div className="border-b border-slate-200 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-xl text-slate-950">
                Отключить Т-Банк?
              </DialogTitle>
              <DialogDescription className="pt-2 leading-6 text-slate-600">
                Доступ через OAuth будет отозван для FinTandem. Повторное
                подключение можно будет выполнить этой же кнопкой.
              </DialogDescription>
            </DialogHeader>
          </div>

          <DialogFooter className="gap-3 px-6 py-5 sm:space-x-0">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={isDisconnecting}
                className="h-11 rounded-2xl border-slate-200 px-5"
              >
                Отмена
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={isDisconnecting}
              onClick={handleDisconnect}
              className="h-11 rounded-2xl px-5"
            >
              {isDisconnecting ? (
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
