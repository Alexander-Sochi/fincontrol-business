"use client";

import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ApiKeysDataOzon, ApiKeysDataWb } from "@/types/types";
import {
  Cable,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

type VaultField = {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  helper?: string;
  secret?: boolean;
  readOnly?: boolean;
  monospace?: boolean;
  onChange?: (value: string) => void;
};

type VaultStatusTone = "emerald" | "amber" | "slate" | "blue";

type WildberriesState = {
  id: string | null;
  name: string;
  token: string;
  expiryDate: string | null;
  isLoading: boolean;
  isSaving: boolean;
  lastSavedAt: string | null;
};

type OzonState = {
  id: string | null;
  name: string;
  clientId: string;
  key: string;
  isLoading: boolean;
  isSaving: boolean;
  lastSavedAt: string | null;
};

const emptyWildberriesState = (): WildberriesState => ({
  id: null,
  name: "",
  token: "",
  expiryDate: null,
  isLoading: true,
  isSaving: false,
  lastSavedAt: null,
});

const emptyOzonState = (): OzonState => ({
  id: null,
  name: "",
  clientId: "",
  key: "",
  isLoading: true,
  isSaving: false,
  lastSavedAt: null,
});

const createWildberriesState = (
  initialData: ApiKeysDataWb | null,
): WildberriesState => ({
  id: initialData?.id ?? null,
  name: initialData?.name ?? "",
  token: initialData?.token ?? "",
  expiryDate: initialData?.expiryDate ?? null,
  isLoading: false,
  isSaving: false,
  lastSavedAt: null,
});

const createOzonState = (initialData: ApiKeysDataOzon | null): OzonState => ({
  id: initialData?.id ?? null,
  name: initialData?.name ?? "",
  clientId: initialData?.clientId ?? "",
  key: initialData?.key ?? "",
  isLoading: false,
  isSaving: false,
  lastSavedAt: null,
});

function formatDateTime(value: string | null) {
  if (!value) {
    return "Не сохранялось";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Не сохранялось";
  }

  return dateTimeFormatter.format(date);
}

function getStatusClasses(tone: VaultStatusTone) {
  return {
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    slate: "border-slate-200 bg-slate-50 text-slate-600",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
  }[tone];
}

function maskSecretValue(value: string) {
  return Array.from(value, () => "•").join("");
}

function normalizeWildberriesPayload(payload: unknown): ApiKeysDataWb | null {
  const rawItems = Array.isArray(payload) ? payload : payload ? [payload] : [];

  for (const item of rawItems) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const candidate = item as Partial<ApiKeysDataWb> & { id?: string | number };

    if (candidate.isDeleted) {
      continue;
    }

    return {
      id: String(candidate.id ?? ""),
      name: typeof candidate.name === "string" ? candidate.name : "",
      token: typeof candidate.token === "string" ? candidate.token : "",
      expiryDate:
        typeof candidate.expiryDate === "string" ? candidate.expiryDate : null,
      isDeleted: Boolean(candidate.isDeleted),
    };
  }

  return null;
}

function normalizeOzonPayload(payload: unknown): ApiKeysDataOzon | null {
  const rawItems = Array.isArray(payload) ? payload : payload ? [payload] : [];

  for (const item of rawItems) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const candidate = item as
      | (Partial<ApiKeysDataOzon> & {
          id?: string | number;
          client_id?: string;
          apiKey?: string;
        })
      | null;

    if (!candidate || candidate.isDeleted) {
      continue;
    }

    return {
      id: String(candidate.id ?? ""),
      name: typeof candidate.name === "string" ? candidate.name : "",
      key:
        typeof candidate.key === "string"
          ? candidate.key
          : typeof candidate.apiKey === "string"
            ? candidate.apiKey
            : "",
      clientId:
        typeof candidate.clientId === "string"
          ? candidate.clientId
          : typeof candidate.client_id === "string"
            ? candidate.client_id
            : "",
      isDeleted: Boolean(candidate.isDeleted),
    };
  }

  return null;
}

async function readErrorMessage(response: Response, fallback: string) {
  try {
    const data = await response.json();

    if (data && typeof data === "object") {
      const error =
        "error" in data && typeof data.error === "string" ? data.error : null;
      const message =
        "message" in data && typeof data.message === "string"
          ? data.message
          : null;

      return error || message || fallback;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

async function copyTextToClipboard(value: string) {
  if (!value) {
    return false;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }

    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "true");
    textarea.style.position = "absolute";
    textarea.style.left = "-9999px";

    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);

    return true;
  } catch {
    return false;
  }
}

function VaultFieldCard({ field }: { field: VaultField }) {
  const [isVisible, setIsVisible] = useState(false);
  const shouldMaskSecret = field.secret && !isVisible && Boolean(field.value);
  const inputName = `vault-field-${field.id}`;

  const handleCopy = async () => {
    const copied = await copyTextToClipboard(field.value);

    if (copied) {
      toast.success(`${field.label} скопирован`);
      return;
    }

    toast.error(`Не удалось скопировать ${field.label.toLowerCase()}`);
  };

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/90 p-4 shadow-[0_18px_40px_-32px_rgba(15,23,42,0.24)]">
      <div className="flex items-center justify-between gap-3">
        <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
          {field.label}
        </label>

        <div className="flex items-center gap-1">
          {field.secret ? (
            <button
              type="button"
              onClick={() => setIsVisible((prev) => !prev)}
              className="rounded-full border border-slate-200 bg-slate-50 p-2 text-slate-500 transition hover:border-slate-300 hover:bg-white hover:text-slate-700"
              aria-label={isVisible ? "Скрыть значение" : "Показать значение"}
            >
              {isVisible ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          ) : null}

          {field.value ? (
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-full border border-slate-200 bg-slate-50 p-2 text-slate-500 transition hover:border-slate-300 hover:bg-white hover:text-slate-700"
              aria-label={`Скопировать ${field.label.toLowerCase()}`}
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {field.readOnly ? (
        <div
          className={cn(
            "mt-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700",
            field.monospace && "font-mono text-[13px]",
          )}
        >
          {field.value || "—"}
        </div>
      ) : (
        <div className="relative mt-3">
          <input
            type="text"
            name={inputName}
            value={field.value}
            onChange={(event) => field.onChange?.(event.target.value)}
            placeholder={field.placeholder}
            autoComplete={field.secret ? "new-password" : "off"}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            data-form-type="other"
            data-lpignore="true"
            data-1p-ignore="true"
            data-bwignore="true"
            className={cn(
              "h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10",
              field.monospace && "font-mono text-[13px]",
              shouldMaskSecret && "caret-slate-900 text-transparent",
            )}
          />

          {shouldMaskSecret ? (
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 flex h-12 items-center overflow-hidden rounded-2xl px-4 text-sm text-slate-900",
                field.monospace && "font-mono text-[13px]",
              )}
            >
              <span className="truncate">{maskSecretValue(field.value)}</span>
            </div>
          ) : null}
        </div>
      )}

      {field.helper ? (
        <p className="mt-2 text-xs leading-5 text-slate-500">{field.helper}</p>
      ) : null}
    </div>
  );
}

function VaultCard({
  badge,
  title,
  description,
  logo,
  logoClassName,
  statusLabel,
  statusTone,
  fields,
  tags,
  footerNote,
  saveLabel,
  isBusy,
  disableSave,
  onSave,
  onDelete,
  deleteLabel = "Очистить",
}: {
  badge: string;
  title: string;
  description: string;
  logo: string;
  logoClassName: string;
  statusLabel: string;
  statusTone: VaultStatusTone;
  fields: VaultField[];
  tags: string[];
  footerNote?: string;
  saveLabel: string;
  isBusy?: boolean;
  disableSave?: boolean;
  onSave: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
}) {
  return (
    <Card className="overflow-hidden rounded-[30px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.34)] backdrop-blur">
      <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] text-sm font-black shadow-[0_20px_40px_-24px_rgba(15,23,42,0.4)]",
                logoClassName,
              )}
            >
              {logo}
            </div>

            <div className="max-w-2xl">
              <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
                {badge}
              </Badge>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                {title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </div>
          </div>

          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
              getStatusClasses(statusTone),
            )}
          >
            <span className="h-2 w-2 rounded-full bg-current" />
            {statusLabel}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-full border border-white/80 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-slate-500"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(241,245,249,0.56))] p-4 sm:p-6">
        <div className="grid gap-4 xl:grid-cols-2">
          {fields.map((field) => (
            <VaultFieldCard key={field.id} field={field} />
          ))}
        </div>
      </div>

      <div
        className={cn(
          "flex flex-col gap-4 border-t border-slate-200 bg-white px-6 py-5 lg:flex-row lg:items-center",
          footerNote ? "lg:justify-between" : "lg:justify-end",
        )}
      >
        {footerNote ? (
          <p className="max-w-2xl text-xs leading-5 text-slate-500">
            {footerNote}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-3">
          {onDelete ? (
            <Button
              type="button"
              variant="outline"
              onClick={onDelete}
              className="h-11 rounded-2xl border-slate-200 px-5 text-slate-600"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {deleteLabel}
            </Button>
          ) : null}

          <Button
            type="button"
            onClick={onSave}
            disabled={Boolean(disableSave) || Boolean(isBusy)}
            className="h-11 rounded-2xl px-5"
          >
            {isBusy ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="mr-2 h-4 w-4" />
            )}
            {saveLabel}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function ApiKeysSettingsScreen({
  initialWildberries,
  initialOzon,
}: {
  initialWildberries: ApiKeysDataWb | null;
  initialOzon: ApiKeysDataOzon | null;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [wildberries, setWildberries] = useState<WildberriesState>(() =>
    createWildberriesState(initialWildberries),
  );
  const [ozon, setOzon] = useState<OzonState>(() =>
    createOzonState(initialOzon),
  );

  async function loadWildberries() {
    setWildberries((current) => ({ ...current, isLoading: true }));

    try {
      const response = await fetch("/api/apiKeys", { cache: "no-store" });

      if (response.status === 204 || response.status === 404) {
        setWildberries((current) => ({
          ...current,
          id: null,
          name: "",
          token: "",
          expiryDate: null,
          isLoading: false,
          isSaving: false,
        }));
        return;
      }

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось загрузить ключ Wildberries",
          ),
        );
      }

      const payload = await response.json();
      const normalized = normalizeWildberriesPayload(payload);

      setWildberries((current) => ({
        ...current,
        id: normalized?.id ?? null,
        name: normalized?.name ?? "",
        token: normalized?.token ?? "",
        expiryDate: normalized?.expiryDate ?? null,
        isLoading: false,
        isSaving: false,
      }));
    } catch (error) {
      setWildberries((current) => ({ ...current, isLoading: false }));
      toast.error(
        error instanceof Error
          ? error.message
          : "Не удалось загрузить ключ Wildberries",
      );
    }
  }

  async function loadOzon() {
    setOzon((current) => ({ ...current, isLoading: true }));

    try {
      const response = await fetch("/api/apiKeysOzon", { cache: "no-store" });

      if (response.status === 204 || response.status === 404) {
        setOzon((current) => ({
          ...current,
          id: null,
          name: "",
          clientId: "",
          key: "",
          isLoading: false,
          isSaving: false,
        }));
        return;
      }

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(response, "Не удалось загрузить ключ Ozon"),
        );
      }

      const payload = await response.json();
      const normalized = normalizeOzonPayload(payload);

      setOzon((current) => ({
        ...current,
        id: normalized?.id ?? null,
        name: normalized?.name ?? "",
        clientId: normalized?.clientId ?? "",
        key: normalized?.key ?? "",
        isLoading: false,
        isSaving: false,
      }));
    } catch (error) {
      setOzon((current) => ({ ...current, isLoading: false }));
      toast.error(
        error instanceof Error
          ? error.message
          : "Не удалось загрузить ключ Ozon",
      );
    }
  }

  async function handleSaveWildberries() {
    const isNew = !wildberries.id;

    setWildberries((current) => ({ ...current, isSaving: true }));

    try {
      const response = await fetch("/api/apiKeys", {
        method: isNew ? "POST" : "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: wildberries.name,
          token: wildberries.token,
          isDeleted: false,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось сохранить ключ Wildberries",
          ),
        );
      }

      const savedAt = new Date().toISOString();

      setWildberries((current) => ({
        ...current,
        isSaving: false,
        lastSavedAt: savedAt,
      }));

      toast.success("Ключ Wildberries сохранён");

      // После сохранения заново читаем данные, чтобы карточка показывала актуальное состояние.
      await loadWildberries();
      setWildberries((current) => ({ ...current, lastSavedAt: savedAt }));
    } catch (error) {
      setWildberries((current) => ({ ...current, isSaving: false }));
      toast.error(
        error instanceof Error
          ? error.message
          : "Не удалось сохранить ключ Wildberries",
      );
    }
  }

  async function handleDeleteWildberries() {
    if (!wildberries.id) {
      setWildberries({
        ...emptyWildberriesState(),
        isLoading: false,
      });
      toast.success("Черновик Wildberries очищен");
      return;
    }

    setWildberries((current) => ({ ...current, isSaving: true }));

    try {
      const response = await fetch("/api/apiKeys", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: wildberries.name,
          token: wildberries.token,
          isDeleted: true,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            "Не удалось удалить ключ Wildberries",
          ),
        );
      }

      toast.success("Ключ Wildberries удалён");
      setWildberries({
        ...emptyWildberriesState(),
        isLoading: false,
      });
    } catch (error) {
      setWildberries((current) => ({ ...current, isSaving: false }));
      toast.error(
        error instanceof Error
          ? error.message
          : "Не удалось удалить ключ Wildberries",
      );
    }
  }

  async function handleSaveOzon() {
    const isNew = !ozon.id;

    setOzon((current) => ({ ...current, isSaving: true }));

    try {
      const response = await fetch("/api/apiKeysOzon", {
        method: isNew ? "POST" : "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(isNew ? {} : { id: ozon.id }),
          name: ozon.name,
          clientId: ozon.clientId,
          key: ozon.key,
          isDeleted: false,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(response, "Не удалось сохранить ключ Ozon"),
        );
      }

      const savedAt = new Date().toISOString();

      setOzon((current) => ({
        ...current,
        isSaving: false,
        lastSavedAt: savedAt,
      }));

      toast.success("Ключ Ozon сохранён");
      await loadOzon();
      setOzon((current) => ({ ...current, lastSavedAt: savedAt }));
    } catch (error) {
      setOzon((current) => ({ ...current, isSaving: false }));
      toast.error(
        error instanceof Error
          ? error.message
          : "Не удалось сохранить ключ Ozon",
      );
    }
  }

  async function handleDeleteOzon() {
    if (!ozon.id) {
      setOzon({
        ...emptyOzonState(),
        isLoading: false,
      });
      toast.success("Черновик Ozon очищен");
      return;
    }

    setOzon((current) => ({ ...current, isSaving: true }));

    try {
      const response = await fetch("/api/apiKeysOzon", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: ozon.id,
          name: ozon.name,
          clientId: ozon.clientId,
          key: ozon.key,
          isDeleted: true,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(response, "Не удалось удалить ключ Ozon"),
        );
      }

      toast.success("Ключ Ozon удалён");
      setOzon({
        ...emptyOzonState(),
        isLoading: false,
      });
    } catch (error) {
      setOzon((current) => ({ ...current, isSaving: false }));
      toast.error(
        error instanceof Error
          ? error.message
          : "Не удалось удалить ключ Ozon",
      );
    }
  }

  const readyCount = [
    wildberries.name && wildberries.token,
    ozon.name && ozon.clientId && ozon.key,
  ].filter(Boolean).length;

  const statusLabel =
    readyCount === 2
      ? "Все каналы готовы"
      : readyCount === 1
        ? "Частично настроено"
        : "Ожидает настройки";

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
              y: {
                type: "spring",
                stiffness: 180,
                damping: 24,
                mass: 0.9,
              },
              filter: { duration: 0.22, ease: "easeOut" },
              clipPath: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
            }
      }
      className="space-y-6 pb-12 pt-6"
    >
      <ReportHero
        eyebrow="Маркетплейсы"
        title="Ключи доступа маркетплейсов"
        description="Подключайте Ozon и Wildberries в одном разделе."
        pills={
          <>
            <ReportPill
              icon={<Store className="h-4 w-4" />}
              label="Ozon и Wildberries"
            />
            <ReportPill
              icon={<ShieldCheck className="h-4 w-4" />}
              label="Управление доступом"
              accent="blue"
            />
            <ReportPill
              icon={<LockKeyhole className="h-4 w-4" />}
              label="Безопасное хранение"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Каналы маркетплейсов"
          value="2"
          description="Ozon и Wildberries."
          icon={<Cable className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Готовые доступы"
          value={`${readyCount}/2`}
          description="Сколько кабинетов уже готовы."
          icon={<KeyRound className="h-5 w-5" />}
          tone="emerald"
        />
        <ReportMetricCard
          label="Проверка"
          value="Сразу"
          description="Состояние видно на странице."
          icon={<RefreshCw className="h-5 w-5" />}
          tone="amber"
        />
        <ReportMetricCard
          label="Статус интеграций"
          value={statusLabel}
          description="Текущая готовность."
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="slate"
        />
      </ReportMetricsGrid>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="lg:pl-4 xl:pl-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
              Маркетплейсы
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              Ключи Ozon и Wildberries
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Все доступы в одном месте.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Единый доступ
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <VaultCard
            badge="Wildberries"
            title="Wildberries"
            description="Доступ к кабинету Wildberries."
            logo="WB"
            logoClassName="bg-[#7c3aed] text-white"
            statusLabel={
              wildberries.isLoading
                ? "Загрузка"
                : wildberries.name && wildberries.token
                  ? "Подключено"
                  : "Не заполнено"
            }
            statusTone={
              wildberries.isLoading
                ? "blue"
                : wildberries.name && wildberries.token
                  ? "emerald"
                  : "slate"
            }
            tags={["Продажи", "Аналитика", "Синхронизация"]}
            fields={[
              {
                id: "wb-name",
                label: "Название подключения",
                value: wildberries.name,
                placeholder: "Основной кабинет Wildberries",
                helper: "Название, чтобы не путать доступы.",
                onChange: (value) =>
                  setWildberries((current) => ({ ...current, name: value })),
              },
              {
                id: "wb-token",
                label: "Ключ доступа Wildberries",
                value: wildberries.token,
                placeholder: "Введите ключ Wildberries",
                helper: "Нужен для работы с кабинетом Wildberries.",
                onChange: (value) =>
                  setWildberries((current) => ({ ...current, token: value })),
                secret: true,
                monospace: true,
              },
              {
                id: "wb-sync",
                label: "Последнее сохранение",
                value: formatDateTime(wildberries.lastSavedAt),
                helper: "Когда данные обновляли в последний раз.",
                readOnly: true,
              },
            ]}
            saveLabel="Сохранить ключ"
            isBusy={wildberries.isLoading || wildberries.isSaving}
            disableSave={!wildberries.name || !wildberries.token}
            onSave={handleSaveWildberries}
            onDelete={handleDeleteWildberries}
          />

          <VaultCard
            badge="Ozon"
            title="Ozon"
            description="Доступ к кабинету Ozon."
            logo="OZ"
            logoClassName="bg-[#2563eb] text-white"
            statusLabel={
              ozon.isLoading
                ? "Загрузка"
                : ozon.name && ozon.clientId && ozon.key
                  ? "Подключено"
                  : "Не заполнено"
            }
            statusTone={
              ozon.isLoading
                ? "blue"
                : ozon.name && ozon.clientId && ozon.key
                  ? "emerald"
                  : "slate"
            }
            tags={["Заказы", "Аналитика", "Операции"]}
            fields={[
              {
                id: "ozon-name",
                label: "Название подключения",
                value: ozon.name,
                placeholder: "Основной кабинет Ozon",
                helper: "Название, чтобы не путать доступы.",
                onChange: (value) =>
                  setOzon((current) => ({ ...current, name: value })),
              },
              {
                id: "ozon-client-id",
                label: "ID кабинета",
                value: ozon.clientId,
                placeholder: "Введите ID кабинета",
                helper: "Идентификатор кабинета Ozon.",
                onChange: (value) =>
                  setOzon((current) => ({ ...current, clientId: value })),
                monospace: true,
              },
              {
                id: "ozon-key",
                label: "Ключ доступа",
                value: ozon.key,
                placeholder: "Введите ключ Ozon",
                helper: "Нужен для работы с кабинетом Ozon.",
                onChange: (value) =>
                  setOzon((current) => ({ ...current, key: value })),
                secret: true,
                monospace: true,
              },
              {
                id: "ozon-sync",
                label: "Последнее сохранение",
                value: formatDateTime(ozon.lastSavedAt),
                helper: "Когда данные обновляли в последний раз.",
                readOnly: true,
              },
            ]}
            saveLabel="Сохранить ключ"
            isBusy={ozon.isLoading || ozon.isSaving}
            disableSave={!ozon.name || !ozon.clientId || !ozon.key}
            onSave={handleSaveOzon}
            onDelete={handleDeleteOzon}
          />
        </div>
      </section>
    </motion.div>
  );
}
