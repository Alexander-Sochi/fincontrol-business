"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  CheckCircle2,
  Database,
  Info,
  KeyRound,
  Link2,
  ListChecks,
  Loader2,
  PlugZap,
  Plus,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  Trash2,
  Unplug,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  connectOneCIntegration,
  disconnectOneCIntegration,
  getOneCIntegrationStatus,
  OneCIntegrationApiError,
  syncOneCIntegrationNow,
  testOneCIntegrationConnection,
  type OneCAuthType,
  type OneCIntegrationConfigPayload,
  type OneCIntegrationStatusResponse,
} from "@/lib/oneCIntegrationApi";
import { cn } from "@/lib/utils";

type FormState = {
  baseUrl: string;
  statementsPath: string;
  authType: OneCAuthType;
  apiKeyHeaderName: string;
  apiKey: string;
  bearerToken: string;
  username: string;
  password: string;
  fromQueryName: string;
  toQueryName: string;
  limitQueryName: string;
  accountsQueryName: string;
  dateFormat: string;
  accountNumbers: string[];
  defaultLookbackDays: string;
  defaultLimit: string;
  syncIntervalMinutes: string;
};

type NormalizedStatus = {
  connected: boolean;
  hasApiKey: boolean;
  hasBearerToken: boolean;
  hasPassword: boolean;
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
  lastErrorMessage: string | null;
  message: string | null;
};

type SyncRange = {
  from: string;
  to: string;
  limit: string;
};

type ActionResult = {
  title: string;
  message: string;
  tone: "emerald" | "blue" | "amber" | "rose";
};

type UnknownRecord = Record<string, unknown>;

const DEFAULT_FORM: FormState = {
  baseUrl: "",
  statementsPath: "/hs/fintandem/operations",
  authType: "none",
  apiKeyHeaderName: "X-API-Key",
  apiKey: "",
  bearerToken: "",
  username: "",
  password: "",
  fromQueryName: "from",
  toQueryName: "to",
  limitQueryName: "limit",
  accountsQueryName: "accounts",
  dateFormat: "yyyy-MM-dd",
  accountNumbers: [],
  defaultLookbackDays: "",
  defaultLimit: "",
  syncIntervalMinutes: "",
};

const AUTH_LABELS: Record<OneCAuthType, string> = {
  none: "Без авторизации",
  apiKey: "API key",
  bearer: "Bearer token",
  basic: "Basic auth",
};

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function getString(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function getOptionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null;
}

function getBoolean(value: unknown) {
  return value === true;
}

function getNumberInputValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? String(value)
    : typeof value === "string" && value.trim()
      ? value
      : "";
}

function getAccountNumbers(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeAuthType(value: unknown): OneCAuthType {
  if (typeof value !== "string") {
    return DEFAULT_FORM.authType;
  }

  const normalized = value.replace(/[_\s-]/g, "").toLowerCase();

  if (normalized === "apikey") {
    return "apiKey";
  }

  if (normalized === "bearer") {
    return "bearer";
  }

  if (normalized === "basic") {
    return "basic";
  }

  return "none";
}

function mergeStatusSources(payload: OneCIntegrationStatusResponse) {
  const raw = payload as UnknownRecord;
  const merged: UnknownRecord = { ...raw };

  for (const key of ["settings", "config", "configuration", "connection"]) {
    if (isRecord(raw[key])) {
      Object.assign(merged, raw[key]);
    }
  }

  const auth = isRecord(raw.auth) ? raw.auth : null;
  const queryNames = isRecord(raw.queryNames) ? raw.queryNames : null;
  const secrets = isRecord(raw.secrets) ? raw.secrets : null;

  if (auth) {
    merged.authType = auth.authType ?? auth.type ?? merged.authType;
    merged.apiKeyHeaderName = auth.apiKeyHeaderName ?? merged.apiKeyHeaderName;
    merged.username = auth.username ?? merged.username;
    merged.hasApiKey = auth.hasApiKey ?? merged.hasApiKey;
    merged.hasBearerToken = auth.hasBearerToken ?? merged.hasBearerToken;
    merged.hasPassword = auth.hasPassword ?? merged.hasPassword;
  }

  if (queryNames) {
    merged.fromQueryName =
      queryNames.fromQueryName ?? queryNames.from ?? merged.fromQueryName;
    merged.toQueryName =
      queryNames.toQueryName ?? queryNames.to ?? merged.toQueryName;
    merged.limitQueryName =
      queryNames.limitQueryName ?? queryNames.limit ?? merged.limitQueryName;
    merged.accountsQueryName =
      queryNames.accountsQueryName ??
      queryNames.accounts ??
      merged.accountsQueryName;
  }

  if (secrets) {
    merged.hasApiKey = secrets.hasApiKey ?? merged.hasApiKey;
    merged.hasBearerToken = secrets.hasBearerToken ?? merged.hasBearerToken;
    merged.hasPassword = secrets.hasPassword ?? merged.hasPassword;
  }

  return merged;
}

function createFormFromStatus(payload: OneCIntegrationStatusResponse) {
  const source = mergeStatusSources(payload);

  return {
    baseUrl: getString(source.baseUrl, DEFAULT_FORM.baseUrl),
    statementsPath: getString(
      source.statementsPath,
      DEFAULT_FORM.statementsPath,
    ),
    authType: normalizeAuthType(source.authType),
    apiKeyHeaderName: getString(
      source.apiKeyHeaderName,
      DEFAULT_FORM.apiKeyHeaderName,
    ),
    apiKey: "",
    bearerToken: "",
    username: getString(source.username, DEFAULT_FORM.username),
    password: "",
    fromQueryName: getString(source.fromQueryName, DEFAULT_FORM.fromQueryName),
    toQueryName: getString(source.toQueryName, DEFAULT_FORM.toQueryName),
    limitQueryName: getString(
      source.limitQueryName,
      DEFAULT_FORM.limitQueryName,
    ),
    accountsQueryName: getString(
      source.accountsQueryName,
      DEFAULT_FORM.accountsQueryName,
    ),
    dateFormat: getString(source.dateFormat, DEFAULT_FORM.dateFormat),
    accountNumbers: getAccountNumbers(source.accountNumbers),
    defaultLookbackDays: getNumberInputValue(source.defaultLookbackDays),
    defaultLimit: getNumberInputValue(source.defaultLimit),
    syncIntervalMinutes: getNumberInputValue(source.syncIntervalMinutes),
  };
}

function normalizeStatus(
  payload: OneCIntegrationStatusResponse,
): NormalizedStatus {
  const source = mergeStatusSources(payload);

  return {
    connected: Boolean(
      source.connected ?? source.isConnected ?? source.enabled ?? false,
    ),
    hasApiKey: getBoolean(source.hasApiKey),
    hasBearerToken: getBoolean(source.hasBearerToken),
    hasPassword: getBoolean(source.hasPassword),
    lastSyncAt:
      getOptionalString(source.lastSyncAt) ??
      getOptionalString(source.lastSuccessfulSyncAt),
    lastSyncStatus: getOptionalString(source.lastSyncStatus),
    lastErrorMessage: getOptionalString(source.lastErrorMessage),
    message: getOptionalString(source.message),
  };
}

function formatDateInput(date: Date) {
  const normalized = new Date(date);
  normalized.setMinutes(
    normalized.getMinutes() - normalized.getTimezoneOffset(),
  );

  return normalized.toISOString().slice(0, 10);
}

function createSyncRange(lookbackDays: string): SyncRange {
  const now = new Date();
  const parsedLookbackDays = Number(lookbackDays);
  const days =
    Number.isInteger(parsedLookbackDays) && parsedLookbackDays >= 0
      ? parsedLookbackDays
      : 30;
  const from = new Date(now);
  from.setDate(from.getDate() - days);

  return {
    from: formatDateInput(from),
    to: formatDateInput(now),
    limit: "",
  };
}

function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return "Не указано";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Не указано"
    : dateTimeFormatter.format(date);
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function getResultMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const data = payload as {
    message?: unknown;
    operationsLoaded?: unknown;
    accountsProcessed?: unknown;
  };

  if (typeof data.message === "string" && data.message.trim()) {
    return data.message.trim();
  }

  if (
    typeof data.operationsLoaded === "number" ||
    typeof data.accountsProcessed === "number"
  ) {
    const operationsLoaded =
      typeof data.operationsLoaded === "number"
        ? data.operationsLoaded
        : "не указано";
    const accountsProcessed =
      typeof data.accountsProcessed === "number"
        ? data.accountsProcessed
        : "не указано";

    return `Операций загружено: ${operationsLoaded}. Счетов обработано: ${accountsProcessed}.`;
  }

  return fallback;
}

function parseIntegerField(
  value: string,
  label: string,
  minValue: number,
): { ok: true; value?: number } | { ok: false; message: string } {
  if (!value.trim()) {
    return { ok: true };
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < minValue) {
    return {
      ok: false,
      message: `${label}: укажите целое число не меньше ${minValue}.`,
    };
  }

  return { ok: true, value: parsed };
}

function normalizePath(value: string) {
  const trimmed = value.trim();

  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function StatusBadge({
  connected,
  loading,
}: {
  connected: boolean;
  loading: boolean;
}) {
  if (loading) {
    return (
      <Badge className="gap-2 rounded-full border-blue-200 bg-blue-50 px-3 py-1.5 text-blue-700">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Проверяем
      </Badge>
    );
  }

  return connected ? (
    <Badge className="gap-2 rounded-full border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Подключено
    </Badge>
  ) : (
    <Badge className="gap-2 rounded-full border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-600">
      <XCircle className="h-3.5 w-3.5" />
      Не подключено
    </Badge>
  );
}

function SecretBadge({ saved }: { saved: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-3 py-1 text-xs",
        saved
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-50 text-slate-500",
      )}
    >
      {saved ? "Секрет сохранен" : "Секрет не задан"}
    </Badge>
  );
}

function Panel({
  title,
  description,
  icon,
  children,
  className,
}: {
  title: string;
  description?: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_28px_70px_-50px_rgba(15,23,42,0.45)]",
        className,
      )}
    >
      <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50/80 px-5 py-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-white text-blue-700 shadow-sm ring-1 ring-slate-200">
            {icon}
          </div>
          <div className="min-w-0">
            <h2 className="break-words text-xl font-semibold text-slate-950">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
                {description}
              </p>
            ) : null}
          </div>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  helper,
  type = "text",
  inputMode,
  autoComplete = "off",
  required,
  mono,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helper?: string;
  type?: string;
  inputMode?: "text" | "numeric" | "decimal" | "url";
  autoComplete?: string;
  required?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-semibold text-slate-900">
        {label}
        {required ? <span className="text-rose-600"> *</span> : null}
      </Label>
      <Input
        id={id}
        value={value}
        type={type}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        spellCheck={false}
        className={cn(
          "h-12 rounded-2xl border-slate-200 bg-white px-4 shadow-none focus-visible:ring-blue-500/25",
          mono && "font-mono text-[13px]",
        )}
      />
      {helper ? (
        <p className="text-xs leading-5 text-slate-500">{helper}</p>
      ) : null}
    </div>
  );
}

function ReadOnlyFact({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-[18px] border border-slate-200 bg-white px-4 py-3">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="text-blue-600">{icon}</span>
        <span>{label}</span>
      </div>
      <p className="mt-2 break-words text-sm font-semibold text-slate-950">
        {value}
      </p>
    </div>
  );
}

export default function OneCIntegrationPage() {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [status, setStatus] = useState<NormalizedStatus | null>(null);
  const [syncRange, setSyncRange] = useState<SyncRange>(
    createSyncRange(DEFAULT_FORM.defaultLookbackDays),
  );
  const [isStatusLoading, setIsStatusLoading] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionResult, setActionResult] = useState<ActionResult | null>(null);

  const connected = Boolean(status?.connected);
  const isBusy =
    isStatusLoading || isTesting || isSaving || isSyncing || isDisconnecting;

  const updateForm = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) => {
      setForm((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  const loadStatus = useCallback(
    async (signal?: AbortSignal, updateResult = true) => {
      setIsStatusLoading(true);
      setErrorMessage(null);

      try {
        const payload = await getOneCIntegrationStatus(signal);
        const nextForm = createFormFromStatus(payload);
        const nextStatus = normalizeStatus(payload);

        setForm(nextForm);
        setStatus(nextStatus);
        setSyncRange((current) => ({
          ...createSyncRange(nextForm.defaultLookbackDays),
          limit: nextForm.defaultLimit || current.limit,
        }));
        if (updateResult) {
          setActionResult(
            nextStatus.message
              ? {
                  title: "Статус 1С",
                  message: nextStatus.message,
                  tone: nextStatus.connected ? "emerald" : "blue",
                }
              : null,
          );
        }
      } catch (error) {
        if (signal?.aborted) {
          return;
        }

        if (error instanceof OneCIntegrationApiError && error.status === 404) {
          setForm(DEFAULT_FORM);
          setStatus({
            connected: false,
            hasApiKey: false,
            hasBearerToken: false,
            hasPassword: false,
            lastSyncAt: null,
            lastSyncStatus: null,
            lastErrorMessage: null,
            message: null,
          });
          setSyncRange(createSyncRange(DEFAULT_FORM.defaultLookbackDays));
          if (updateResult) {
            setActionResult(null);
          }
          return;
        }

        const message = getErrorMessage(
          error,
          "Не удалось получить статус подключения 1С.",
        );
        setErrorMessage(message);
        toast.error(message);
      } finally {
        if (!signal?.aborted) {
          setIsStatusLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadStatus(controller.signal);

    return () => controller.abort();
  }, [loadStatus]);

  const accountNumbers = useMemo(
    () => form.accountNumbers.map((item) => item.trim()).filter(Boolean),
    [form.accountNumbers],
  );

  const validateAndBuildPayload = useCallback(() => {
    const baseUrl = form.baseUrl.trim();

    if (!baseUrl) {
      return {
        ok: false as const,
        message: "Укажите адрес опубликованного сервиса 1С.",
      };
    }

    try {
      const url = new URL(baseUrl);

      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return {
          ok: false as const,
          message: "Адрес 1С должен начинаться с http:// или https://.",
        };
      }
    } catch {
      return {
        ok: false as const,
        message: "Укажите корректный адрес сервиса 1С.",
      };
    }

    if (!form.statementsPath.trim()) {
      return {
        ok: false as const,
        message: "Укажите путь к операциям в HTTP-сервисе 1С.",
      };
    }

    if (form.authType === "apiKey") {
      if (!form.apiKeyHeaderName.trim()) {
        return {
          ok: false as const,
          message: "Укажите название заголовка для API-ключа.",
        };
      }

      if (!form.apiKey.trim() && !status?.hasApiKey) {
        return { ok: false as const, message: "Введите API-ключ." };
      }
    }

    if (
      form.authType === "bearer" &&
      !form.bearerToken.trim() &&
      !status?.hasBearerToken
    ) {
      return { ok: false as const, message: "Введите Bearer-токен." };
    }

    if (form.authType === "basic") {
      if (!form.username.trim()) {
        return { ok: false as const, message: "Введите логин." };
      }

      if (!form.password.trim() && !status?.hasPassword) {
        return { ok: false as const, message: "Введите пароль." };
      }
    }

    for (const [value, label, minValue] of [
      [form.defaultLookbackDays, "Глубина загрузки", 0],
      [form.defaultLimit, "Лимит операций", 1],
      [form.syncIntervalMinutes, "Интервал автосинхронизации", 1],
    ] as const) {
      const parsed = parseIntegerField(value, label, minValue);

      if (!parsed.ok) {
        return { ok: false as const, message: parsed.message };
      }
    }

    const defaultLookbackDays = parseIntegerField(
      form.defaultLookbackDays,
      "Глубина загрузки",
      0,
    );
    const defaultLimit = parseIntegerField(
      form.defaultLimit,
      "Лимит операций",
      1,
    );
    const syncIntervalMinutes = parseIntegerField(
      form.syncIntervalMinutes,
      "Интервал автосинхронизации",
      1,
    );

    if (
      !defaultLookbackDays.ok ||
      !defaultLimit.ok ||
      !syncIntervalMinutes.ok
    ) {
      return {
        ok: false as const,
        message: "Проверьте числовые настройки синхронизации.",
      };
    }

    const payload: OneCIntegrationConfigPayload = {
      baseUrl,
      statementsPath: normalizePath(form.statementsPath),
      authType: form.authType,
      fromQueryName: form.fromQueryName.trim() || DEFAULT_FORM.fromQueryName,
      toQueryName: form.toQueryName.trim() || DEFAULT_FORM.toQueryName,
      limitQueryName: form.limitQueryName.trim() || DEFAULT_FORM.limitQueryName,
      accountsQueryName:
        form.accountsQueryName.trim() || DEFAULT_FORM.accountsQueryName,
      dateFormat: form.dateFormat.trim() || DEFAULT_FORM.dateFormat,
      accountNumbers,
      ...(defaultLookbackDays.value !== undefined
        ? { defaultLookbackDays: defaultLookbackDays.value }
        : {}),
      ...(defaultLimit.value !== undefined
        ? { defaultLimit: defaultLimit.value }
        : {}),
      ...(syncIntervalMinutes.value !== undefined
        ? { syncIntervalMinutes: syncIntervalMinutes.value }
        : {}),
    };

    if (form.authType === "apiKey") {
      payload.apiKeyHeaderName =
        form.apiKeyHeaderName.trim() || DEFAULT_FORM.apiKeyHeaderName;

      if (form.apiKey.trim()) {
        payload.apiKey = form.apiKey.trim();
      }
    }

    if (form.authType === "bearer" && form.bearerToken.trim()) {
      payload.bearerToken = form.bearerToken.trim();
    }

    if (form.authType === "basic") {
      payload.username = form.username.trim();

      if (form.password.trim()) {
        payload.password = form.password;
      }
    }

    return { ok: true as const, payload };
  }, [accountNumbers, form, status]);

  async function handleTestConnection() {
    const result = validateAndBuildPayload();

    if (!result.ok) {
      setErrorMessage(result.message);
      toast.error(result.message);
      return;
    }

    setIsTesting(true);
    setErrorMessage(null);

    try {
      const payload = await testOneCIntegrationConnection(result.payload);
      const message = getResultMessage(
        payload,
        "Подключение 1С успешно проверено.",
      );

      setActionResult({
        title: "Проверка подключения",
        message,
        tone: "emerald",
      });
      toast.success(message);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Не удалось проверить подключение 1С.",
      );
      setErrorMessage(message);
      setActionResult({
        title: "Проверка подключения",
        message,
        tone: "rose",
      });
      toast.error(message);
    } finally {
      setIsTesting(false);
    }
  }

  async function handleSave() {
    const result = validateAndBuildPayload();

    if (!result.ok) {
      setErrorMessage(result.message);
      toast.error(result.message);
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const payload = await connectOneCIntegration(result.payload);
      const message = getResultMessage(payload, "Подключение 1С сохранено.");

      setActionResult({
        title: "Сохранение подключения",
        message,
        tone: "emerald",
      });
      toast.success(message);
      await loadStatus(undefined, false);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Не удалось сохранить подключение 1С.",
      );
      setErrorMessage(message);
      setActionResult({
        title: "Сохранение подключения",
        message,
        tone: "rose",
      });
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSyncNow() {
    const parsedLimit = parseIntegerField(syncRange.limit, "Лимит операций", 1);

    if (!parsedLimit.ok) {
      setErrorMessage(parsedLimit.message);
      toast.error(parsedLimit.message);
      return;
    }

    setIsSyncing(true);
    setErrorMessage(null);

    try {
      const payload = await syncOneCIntegrationNow({
        ...(syncRange.from ? { from: syncRange.from } : {}),
        ...(syncRange.to ? { to: syncRange.to } : {}),
        ...(parsedLimit.value !== undefined
          ? { limit: parsedLimit.value }
          : {}),
        ...(accountNumbers.length ? { accountNumbers } : {}),
      });
      const message = getResultMessage(payload, "Синхронизация 1С запущена.");

      setActionResult({
        title: "Синхронизация",
        message,
        tone: "emerald",
      });
      toast.success(message);
      await loadStatus(undefined, false);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Не удалось запустить синхронизацию 1С.",
      );
      setErrorMessage(message);
      setActionResult({
        title: "Синхронизация",
        message,
        tone: "rose",
      });
      toast.error(message);
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleDisconnect() {
    setIsDisconnecting(true);
    setErrorMessage(null);

    try {
      const payload = await disconnectOneCIntegration();
      const message = getResultMessage(payload, "Интеграция 1С отключена.");

      setDisconnectOpen(false);
      setActionResult({
        title: "Отключение",
        message,
        tone: "amber",
      });
      toast.success(message);
      await loadStatus(undefined, false);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Не удалось отключить интеграцию 1С.",
      );
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsDisconnecting(false);
    }
  }

  const secretStatusLabel = useMemo(() => {
    if (form.authType === "apiKey") {
      return status?.hasApiKey ? "API key сохранен" : "API key не задан";
    }

    if (form.authType === "bearer") {
      return status?.hasBearerToken
        ? "Bearer token сохранен"
        : "Bearer token не задан";
    }

    if (form.authType === "basic") {
      return status?.hasPassword ? "Пароль сохранен" : "Пароль не задан";
    }

    return "Секрет не используется";
  }, [form.authType, status]);

  const resultClasses = actionResult
    ? {
        emerald: "border-emerald-200 bg-emerald-50 text-emerald-800",
        blue: "border-blue-200 bg-blue-50 text-blue-800",
        amber: "border-amber-200 bg-amber-50 text-amber-900",
        rose: "border-rose-200 bg-rose-50 text-rose-800",
      }[actionResult.tone]
    : "";

  return (
    <div className="space-y-6 pb-12 pt-6">
      <ReportHero
        eyebrow="Настройки"
        title="Интеграция с 1С"
        description="Подключите HTTP-сервис 1С, чтобы загружать операции по расчетным счетам в FinTandem."
        pills={
          <>
            <ReportPill
              icon={<Server className="h-4 w-4" />}
              label="HTTP-сервис"
            />
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label="Секреты скрыты"
              accent="blue"
            />
            <ReportPill
              icon={<RefreshCw className="h-4 w-4" />}
              label="Ручная синхронизация"
              accent="emerald"
            />
          </>
        }
      />

      <Card className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-[0_24px_60px_-44px_rgba(15,23,42,0.38)]">
        <div className="grid gap-3 md:grid-cols-3">
          <ReadOnlyFact
            icon={
              connected ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <PlugZap className="h-4 w-4" />
              )
            }
            label="Статус"
            value={
              isStatusLoading
                ? "Проверяем"
                : connected
                  ? "Подключено"
                  : "Не подключено"
            }
          />
          <ReadOnlyFact
            icon={<KeyRound className="h-4 w-4" />}
            label="Способ доступа"
            value={`${AUTH_LABELS[form.authType]} · ${secretStatusLabel}`}
          />
          <ReadOnlyFact
            icon={<Database className="h-4 w-4" />}
            label="Последняя синхронизация"
            value={formatDateTime(status?.lastSyncAt)}
          />
        </div>
      </Card>

      {errorMessage ? (
        <div className="rounded-[18px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      {actionResult ? (
        <div className={cn("rounded-[18px] border px-4 py-3", resultClasses)}>
          <p className="text-sm font-semibold">{actionResult.title}</p>
          <p className="mt-1 text-sm leading-6">{actionResult.message}</p>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Panel
            title="Подключение к 1С"
            description="Заполните адрес сервиса, способ доступа и список счетов. Дополнительные параметры можно оставить по умолчанию."
            icon={<Link2 className="h-5 w-5" />}
          >
            <div className="space-y-8">
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
                    <Link2 className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-950">
                    Адрес сервиса
                  </h3>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                  <TextField
                    id="one-c-base-url"
                    label="Адрес 1С"
                    value={form.baseUrl}
                    onChange={(value) => updateForm("baseUrl", value)}
                    placeholder="https://example.ru"
                    helper="Адрес публикации 1С без пути к операциям."
                    inputMode="url"
                    required
                    mono
                  />
                  <TextField
                    id="one-c-statements-path"
                    label="Путь к операциям"
                    value={form.statementsPath}
                    onChange={(value) => updateForm("statementsPath", value)}
                    placeholder="/hs/fintandem/operations"
                    helper="Обычно /hs/fintandem/operations."
                    required
                    mono
                  />
                </div>
              </section>

              <section className="space-y-4 border-t border-slate-200 pt-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
                      <KeyRound className="h-4 w-4" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-950">
                      Доступ к сервису
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {form.authType === "apiKey" ? (
                      <SecretBadge saved={Boolean(status?.hasApiKey)} />
                    ) : null}
                    {form.authType === "bearer" ? (
                      <SecretBadge saved={Boolean(status?.hasBearerToken)} />
                    ) : null}
                    {form.authType === "basic" ? (
                      <SecretBadge saved={Boolean(status?.hasPassword)} />
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-slate-900">
                      Способ авторизации
                    </Label>
                    <Select
                      value={form.authType}
                      onValueChange={(value) =>
                        updateForm("authType", value as OneCAuthType)
                      }
                    >
                      <SelectTrigger className="h-12 rounded-2xl border-slate-200 bg-white px-4 shadow-none">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Без авторизации</SelectItem>
                        <SelectItem value="apiKey">
                          API-ключ в заголовке
                        </SelectItem>
                        <SelectItem value="bearer">Bearer-токен</SelectItem>
                        <SelectItem value="basic">Логин и пароль</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {form.authType === "apiKey" ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                      <TextField
                        id="one-c-api-key-header"
                        label="Название заголовка"
                        value={form.apiKeyHeaderName}
                        onChange={(value) =>
                          updateForm("apiKeyHeaderName", value)
                        }
                        placeholder="X-API-Key"
                        required
                        mono
                      />
                      <TextField
                        id="one-c-api-key"
                        label="API-ключ"
                        value={form.apiKey}
                        onChange={(value) => updateForm("apiKey", value)}
                        placeholder={
                          status?.hasApiKey
                            ? "Оставьте пустым, чтобы не менять ключ"
                            : "Введите API-ключ"
                        }
                        type="password"
                        autoComplete="new-password"
                        required={!status?.hasApiKey}
                        mono
                      />
                    </div>
                  ) : null}

                  {form.authType === "bearer" ? (
                    <TextField
                      id="one-c-bearer-token"
                      label="Bearer-токен"
                      value={form.bearerToken}
                      onChange={(value) => updateForm("bearerToken", value)}
                      placeholder={
                        status?.hasBearerToken
                          ? "Оставьте пустым, чтобы не менять токен"
                          : "Введите Bearer-токен"
                      }
                      type="password"
                      autoComplete="new-password"
                      required={!status?.hasBearerToken}
                      mono
                    />
                  ) : null}

                  {form.authType === "basic" ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                      <TextField
                        id="one-c-basic-username"
                        label="Логин"
                        value={form.username}
                        onChange={(value) => updateForm("username", value)}
                        placeholder="user"
                        autoComplete="username"
                        required
                        mono
                      />
                      <TextField
                        id="one-c-basic-password"
                        label="Пароль"
                        value={form.password}
                        onChange={(value) => updateForm("password", value)}
                        placeholder={
                          status?.hasPassword
                            ? "Оставьте пустым, чтобы не менять пароль"
                            : "Введите пароль"
                        }
                        type="password"
                        autoComplete="new-password"
                        required={!status?.hasPassword}
                        mono
                      />
                    </div>
                  ) : null}
                </div>
              </section>

              <section className="space-y-4 border-t border-slate-200 pt-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-100">
                    <ListChecks className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-950">
                      Счета для загрузки
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Если список пустой, запрос пойдет без ограничения по
                      счетам.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {form.accountNumbers.length ? (
                    form.accountNumbers.map((accountNumber, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          value={accountNumber}
                          onChange={(event) => {
                            const nextAccounts = [...form.accountNumbers];
                            nextAccounts[index] = event.target.value;
                            updateForm("accountNumbers", nextAccounts);
                          }}
                          placeholder="40702810000000000000"
                          inputMode="numeric"
                          className="h-12 rounded-2xl border-slate-200 bg-white px-4 font-mono text-[13px] shadow-none focus-visible:ring-blue-500/25"
                          aria-label={`Расчетный счет ${index + 1}`}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            updateForm(
                              "accountNumbers",
                              form.accountNumbers.filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                            );
                          }}
                          className="h-12 w-12 shrink-0 rounded-2xl border-rose-200 p-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          aria-label="Удалить счет"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-[18px] border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600">
                      Счета не указаны.
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      updateForm("accountNumbers", [...form.accountNumbers, ""])
                    }
                    className="h-11 rounded-2xl border-slate-200 px-4 text-slate-700"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Добавить счет
                  </Button>
                </div>
              </section>

              <Accordion type="single" collapsible className="border-t pt-2">
                <AccordionItem
                  value="advanced"
                  className="rounded-[20px] border border-slate-200 bg-slate-50/80 px-4"
                >
                  <AccordionTrigger className="py-4 text-left hover:no-underline">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-slate-700 ring-1 ring-slate-200">
                        <Server className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-slate-950">
                          Дополнительные настройки
                        </span>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          Параметры запроса и значения по умолчанию.
                        </p>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 pt-0">
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                      <TextField
                        id="one-c-from-query"
                        label="Дата начала"
                        value={form.fromQueryName}
                        onChange={(value) => updateForm("fromQueryName", value)}
                        placeholder="from"
                        mono
                      />
                      <TextField
                        id="one-c-to-query"
                        label="Дата окончания"
                        value={form.toQueryName}
                        onChange={(value) => updateForm("toQueryName", value)}
                        placeholder="to"
                        mono
                      />
                      <TextField
                        id="one-c-limit-query"
                        label="Лимит"
                        value={form.limitQueryName}
                        onChange={(value) =>
                          updateForm("limitQueryName", value)
                        }
                        placeholder="limit"
                        mono
                      />
                      <TextField
                        id="one-c-accounts-query"
                        label="Счета"
                        value={form.accountsQueryName}
                        onChange={(value) =>
                          updateForm("accountsQueryName", value)
                        }
                        placeholder="accounts"
                        mono
                      />
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                      <TextField
                        id="one-c-date-format"
                        label="Формат даты"
                        value={form.dateFormat}
                        onChange={(value) => updateForm("dateFormat", value)}
                        placeholder="yyyy-MM-dd"
                        mono
                      />
                      <TextField
                        id="one-c-default-lookback"
                        label="Глубина загрузки, дней"
                        value={form.defaultLookbackDays}
                        onChange={(value) =>
                          updateForm("defaultLookbackDays", value)
                        }
                        placeholder="30"
                        type="number"
                        inputMode="numeric"
                      />
                      <TextField
                        id="one-c-default-limit"
                        label="Лимит операций"
                        value={form.defaultLimit}
                        onChange={(value) => updateForm("defaultLimit", value)}
                        placeholder="1000"
                        type="number"
                        inputMode="numeric"
                      />
                      <TextField
                        id="one-c-sync-interval"
                        label="Автосинхронизация, минут"
                        value={form.syncIntervalMinutes}
                        onChange={(value) =>
                          updateForm("syncIntervalMinutes", value)
                        }
                        placeholder="60"
                        type="number"
                        inputMode="numeric"
                      />
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </Panel>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Panel
            title="Действия"
            description="Проверьте доступ, сохраните настройки или отключите 1С."
            icon={<PlugZap className="h-5 w-5" />}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-900">
                  Текущий статус
                </span>
                <StatusBadge connected={connected} loading={isStatusLoading} />
              </div>

              <div className="grid gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleTestConnection()}
                  disabled={isBusy}
                  className="h-12 rounded-2xl border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800"
                >
                  {isTesting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <PlugZap className="mr-2 h-4 w-4" />
                  )}
                  Проверить подключение
                </Button>
                <Button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={isBusy}
                  className="h-12 rounded-2xl px-5"
                >
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Сохранить
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void loadStatus()}
                  disabled={isBusy}
                  className="h-12 rounded-2xl border-slate-200 text-slate-700"
                >
                  <RefreshCw
                    className={cn(
                      "mr-2 h-4 w-4",
                      isStatusLoading && "animate-spin",
                    )}
                  />
                  Обновить статус
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDisconnectOpen(true)}
                  disabled={isBusy || !connected}
                  className="h-12 rounded-2xl border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                >
                  <Unplug className="mr-2 h-4 w-4" />
                  Отключить
                </Button>
              </div>
            </div>
          </Panel>

          <Panel
            title="Синхронизация"
            description="Запустите загрузку операций вручную за выбранный период."
            icon={<CalendarDays className="h-5 w-5" />}
          >
            <div className="space-y-4">
              <div className="grid gap-3">
                <TextField
                  id="one-c-sync-from"
                  label="Период с"
                  value={syncRange.from}
                  onChange={(value) =>
                    setSyncRange((current) => ({ ...current, from: value }))
                  }
                  type="date"
                />
                <TextField
                  id="one-c-sync-to"
                  label="Период по"
                  value={syncRange.to}
                  onChange={(value) =>
                    setSyncRange((current) => ({ ...current, to: value }))
                  }
                  type="date"
                />
                <TextField
                  id="one-c-sync-limit"
                  label="Лимит операций"
                  value={syncRange.limit}
                  onChange={(value) =>
                    setSyncRange((current) => ({ ...current, limit: value }))
                  }
                  placeholder={form.defaultLimit || "Без лимита"}
                  type="number"
                  inputMode="numeric"
                />
              </div>

              <Button
                type="button"
                onClick={() => void handleSyncNow()}
                disabled={isBusy || !connected}
                className="h-12 w-full rounded-2xl px-5"
              >
                {isSyncing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Синхронизировать сейчас
              </Button>

              {!connected ? (
                <div className="flex gap-3 rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-5 text-amber-900">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  Сначала сохраните и проверьте подключение 1С.
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel title="Сведения" icon={<Info className="h-5 w-5" />}>
            <div className="grid gap-3">
              <ReadOnlyFact
                icon={<ShieldCheck className="h-4 w-4" />}
                label="Секреты"
                value={secretStatusLabel}
              />
              <ReadOnlyFact
                icon={<Database className="h-4 w-4" />}
                label="Последняя синхронизация"
                value={formatDateTime(status?.lastSyncAt)}
              />
              {status?.lastErrorMessage ? (
                <div className="rounded-[18px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800">
                  {status.lastErrorMessage}
                </div>
              ) : null}
            </div>
          </Panel>
        </aside>
      </div>

      <Dialog open={disconnectOpen} onOpenChange={setDisconnectOpen}>
        <DialogContent className="gap-0 overflow-hidden rounded-[28px] border border-slate-200 bg-white p-0 sm:max-w-[520px]">
          <div className="border-b border-slate-200 bg-slate-50 px-6 pb-5 pt-6">
            <DialogHeader className="text-left">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[18px] bg-rose-50 text-rose-700 ring-1 ring-rose-200">
                <Unplug className="h-5 w-5" />
              </div>
              <DialogTitle className="text-2xl font-semibold text-slate-950">
                Отключить интеграцию с 1С?
              </DialogTitle>
              <DialogDescription className="pt-2 text-sm leading-6 text-slate-600">
                Автоматическая загрузка операций из 1С остановится. Уже
                загруженные данные останутся в FinTandem.
              </DialogDescription>
            </DialogHeader>
          </div>

          <DialogFooter className="gap-3 px-6 py-5 sm:grid sm:grid-cols-2 sm:space-x-0">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={isDisconnecting}
                className="h-12 rounded-2xl border-slate-200 bg-white text-slate-700"
              >
                Отмена
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={isDisconnecting}
              onClick={() => void handleDisconnect()}
              className="h-12 rounded-2xl bg-rose-600 text-white hover:bg-rose-700"
            >
              {isDisconnecting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Unplug className="mr-2 h-4 w-4" />
              )}
              Отключить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
