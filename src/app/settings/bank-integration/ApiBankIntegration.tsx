"use client";

import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  KeyRound,
  Loader2,
  LockKeyhole,
  RefreshCw,
  Trash2,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type TBankAccessTokenSettings = {
  id: string;
  hasAccessToken: boolean;
  maskedAccessToken: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

type StatusTone = "emerald" | "blue" | "slate";

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function normalizeTBankPayload(
  payload: unknown,
): TBankAccessTokenSettings | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const candidate = payload as Partial<TBankAccessTokenSettings> & {
    id?: string | number;
  };

  return {
    id: candidate.id === undefined ? "" : String(candidate.id),
    hasAccessToken: Boolean(candidate.hasAccessToken),
    maskedAccessToken:
      typeof candidate.maskedAccessToken === "string"
        ? candidate.maskedAccessToken
        : null,
    createdAt:
      typeof candidate.createdAt === "string" ? candidate.createdAt : null,
    updatedAt:
      typeof candidate.updatedAt === "string" ? candidate.updatedAt : null,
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
    slate: "border-slate-200 bg-slate-50 text-slate-600",
  }[tone];
}

function StatusPill({
  isLoading,
  hasConnection,
}: {
  isLoading: boolean;
  hasConnection: boolean;
}) {
  const tone: StatusTone = isLoading
    ? "blue"
    : hasConnection
      ? "emerald"
      : "slate";
  const label = isLoading
    ? "Проверяем"
    : hasConnection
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
  const [settings, setSettings] = useState<TBankAccessTokenSettings | null>(
    null,
  );
  const [accessToken, setAccessToken] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const hasConnection = Boolean(settings?.hasAccessToken);
  const isBusy = isLoading || isSaving || isDeleting;
  const updatedAt = settings?.updatedAt ?? settings?.createdAt ?? null;

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setInlineError(null);

    try {
      const response = await fetch("/api/tbank-access-token", {
        cache: "no-store",
      });

      if (response.status === 204 || response.status === 404) {
        setSettings(null);
        return;
      }

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось получить настройки токена Т-Банка",
          ),
        );
      }

      const normalized = normalizeTBankPayload(await response.json());

      setSettings(normalized);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Не удалось получить настройки токена Т-Банка";

      setInlineError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedAccessToken = accessToken.trim();

    if (!trimmedAccessToken) {
      const message = "Введите accessToken, чтобы сохранить изменения.";

      setInlineError(message);
      toast.warning("Введите токен Т-Банка");
      return;
    }

    setIsSaving(true);
    setInlineError(null);

    try {
      const response = await fetch("/api/tbank-access-token", {
        method: hasConnection ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accessToken: trimmedAccessToken,
          useSandbox: false,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось сохранить токен Т-Банка",
          ),
        );
      }

      setAccessToken("");
      toast.success(
        hasConnection ? "Токен Т-Банка обновлен" : "Токен Т-Банка сохранен",
      );
      await loadSettings();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Не удалось сохранить токен Т-Банка";

      setInlineError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!hasConnection) {
      setAccessToken("");
      setDeleteDialogOpen(false);
      return;
    }

    setIsDeleting(true);
    setInlineError(null);

    try {
      const response = await fetch("/api/tbank-access-token", {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(response, "Не удалось удалить токен Т-Банка"),
        );
      }

      setAccessToken("");
      toast.success("Токен Т-Банка удален");
      setDeleteDialogOpen(false);
      await loadSettings();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Не удалось удалить токен Т-Банка";

      setInlineError(message);
      toast.error(message);
    } finally {
      setIsDeleting(false);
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
                  Прямое подключение
                </Badge>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  Т-Банк
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Управляйте access token для автоматической загрузки банковских
                  операций. Полный токен показывается только в поле ввода и
                  очищается после сохранения.
                </p>
              </div>
            </div>

            <StatusPill isLoading={isLoading} hasConnection={hasConnection} />
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="grid gap-6 bg-[linear-gradient(180deg,rgba(248,250,252,0.9),rgba(241,245,249,0.64))] p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)]">
            <div className="rounded-[28px] border border-white/80 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="text-base font-semibold text-slate-950">
                    Настройки токена
                  </div>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Введите новый токен, чтобы подключить или заменить
                    интеграцию с Т-Банком.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                  <LockKeyhole className="h-4 w-4 text-blue-600" />
                  Secret input
                </div>
              </div>

              <div className="mt-5 space-y-5">
                <div className="space-y-2">
                  <Label
                    htmlFor="tbank-access-token"
                    className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400"
                  >
                    AccessToken
                  </Label>
                  <Input
                    id="tbank-access-token"
                    name="tbank-access-token"
                    type="password"
                    value={accessToken}
                    onChange={(event) => setAccessToken(event.target.value)}
                    placeholder={
                      hasConnection
                        ? "Введите новый токен, чтобы заменить текущий"
                        : "Введите access token Т-Банка"
                    }
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={isBusy}
                    aria-invalid={Boolean(inlineError)}
                    className="h-12 rounded-2xl border-slate-200 bg-slate-50/80 px-4 font-mono text-[13px] shadow-none transition focus-visible:border-blue-400 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-500/10"
                  />
                  <p className="text-xs leading-5 text-slate-500">
                    Полный токен не сохраняется в браузере и не отображается
                    после успешного сохранения.
                  </p>
                </div>

                {inlineError ? (
                  <div className="flex gap-3 rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{inlineError}</span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-4">
              <InfoTile
                icon={
                  hasConnection ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )
                }
                label="Состояние"
                value={hasConnection ? "Токен подключен" : "Токен не добавлен"}
                loading={isLoading}
              />
              <InfoTile
                icon={<KeyRound className="h-4 w-4" />}
                label="Текущий токен"
                value={settings?.maskedAccessToken || "—"}
                loading={isLoading}
                monospace
              />
              <InfoTile
                icon={<Clock3 className="h-4 w-4" />}
                label="Последнее обновление"
                value={formatDateTime(updatedAt)}
                loading={isLoading}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-200 bg-white px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="text-xs leading-5 text-slate-500">
              После успешной операции настройки обновляются повторным
              GET-запросом.
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={!hasConnection || isBusy}
                onClick={() => setDeleteDialogOpen(true)}
                className="h-11 rounded-2xl border-rose-200 px-5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Удалить токен
              </Button>

              <Button
                type="submit"
                disabled={isBusy}
                className="h-11 rounded-2xl px-5"
              >
                {isSaving ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="mr-2 h-4 w-4" />
                )}
                Сохранить
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="rounded-[24px] border-slate-200 bg-white p-0 shadow-[0_30px_90px_-50px_rgba(15,23,42,0.45)] sm:max-w-md">
          <div className="border-b border-slate-200 px-6 py-5">
            <DialogHeader>
              <DialogTitle className="text-xl text-slate-950">
                Удалить токен Т-Банка?
              </DialogTitle>
              <DialogDescription className="pt-2 leading-6 text-slate-600">
                Интеграция перестанет получать данные по прямому подключению,
                пока вы не добавите новый accessToken.
              </DialogDescription>
            </DialogHeader>
          </div>

          <DialogFooter className="gap-3 px-6 py-5 sm:space-x-0">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={isDeleting}
                className="h-11 rounded-2xl border-slate-200 px-5"
              >
                Отмена
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDelete}
              className="h-11 rounded-2xl px-5"
            >
              {isDeleting ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Удалить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
