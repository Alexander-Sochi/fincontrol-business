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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchOzonApiKeyInfo } from "@/lib/apiKeysOzonInfo";
import { cn } from "@/lib/utils";
import type {
  ApiKeyAccessCheckResponse,
  ApiKeyInfoResponse,
  ApiKeysDataOzon,
  ApiKeysDataWb,
} from "@/types/types";
import {
  AlertTriangle,
  Cable,
  CalendarClock,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Fingerprint,
  Info,
  KeyRound,
  Layers3,
  ListChecks,
  LockKeyhole,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
  UserRound,
  XCircle,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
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
  tokenType: string | null;
  tokenStatus: string;
  testContourStatus: string;
  tokenCreatedAt: string | null;
  accessLevel: string | null;
  wildberriesTokenId: string | null;
  wildberriesSellerId: string | null;
  tokenCategories: string[];
  isTokenActive: boolean;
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

type OzonInfoState = {
  data: ApiKeyInfoResponse | null;
  isLoading: boolean;
  isMissing: boolean;
  error: string | null;
};

const emptyWildberriesState = (): WildberriesState => ({
  id: null,
  name: "",
  token: "",
  expiryDate: null,
  tokenType: null,
  tokenStatus: "",
  testContourStatus: "",
  tokenCreatedAt: null,
  accessLevel: null,
  wildberriesTokenId: null,
  wildberriesSellerId: null,
  tokenCategories: [],
  isTokenActive: false,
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

const emptyOzonInfoState = (): OzonInfoState => ({
  data: null,
  isLoading: true,
  isMissing: false,
  error: null,
});

const createWildberriesState = (
  initialData: ApiKeysDataWb | null,
): WildberriesState => ({
  id: initialData?.id ?? null,
  name: initialData?.name ?? "",
  token: initialData?.token ?? "",
  expiryDate: initialData?.expiryDate ?? null,
  tokenType: initialData?.tokenType ?? null,
  tokenStatus: initialData?.tokenStatus ?? "",
  testContourStatus: initialData?.testContourStatus ?? "",
  tokenCreatedAt: initialData?.tokenCreatedAt ?? null,
  accessLevel: initialData?.accessLevel ?? null,
  wildberriesTokenId: initialData?.wildberriesTokenId ?? null,
  wildberriesSellerId: initialData?.wildberriesSellerId ?? null,
  tokenCategories: initialData?.tokenCategories ?? [],
  isTokenActive: Boolean(initialData?.isTokenActive),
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

    const candidate = item as Partial<ApiKeysDataWb> & {
      id?: string | number;
      wildberriesToken?: string;
    };

    if (candidate.isDeleted) {
      continue;
    }

    return {
      id: String(candidate.id ?? ""),
      name: typeof candidate.name === "string" ? candidate.name : "",
      token:
        typeof candidate.token === "string"
          ? candidate.token
          : typeof candidate.wildberriesToken === "string"
            ? candidate.wildberriesToken
            : "",
      expiryDate:
        typeof candidate.expiryDate === "string" ? candidate.expiryDate : null,
      isDeleted: candidate.isDeleted ?? false,
      companyId:
        typeof candidate.companyId === "string" ? candidate.companyId : "",
      createdDate:
        typeof candidate.createdDate === "string"
          ? candidate.createdDate
          : null,
      wildberriesTokenId:
        typeof candidate.wildberriesTokenId === "string"
          ? candidate.wildberriesTokenId
          : null,
      wildberriesSellerId:
        typeof candidate.wildberriesSellerId === "string"
          ? candidate.wildberriesSellerId
          : null,
      tokenType:
        typeof candidate.tokenType === "string" ? candidate.tokenType : null,
      tokenFor:
        typeof candidate.tokenFor === "string" ? candidate.tokenFor : null,
      isTest: typeof candidate.isTest === "boolean" ? candidate.isTest : null,
      isReadOnly:
        typeof candidate.isReadOnly === "boolean" ? candidate.isReadOnly : null,
      accessMask:
        typeof candidate.accessMask === "number" ? candidate.accessMask : null,
      accessLevel:
        typeof candidate.accessLevel === "string"
          ? candidate.accessLevel
          : null,
      tokenCreatedAt:
        typeof candidate.tokenCreatedAt === "string"
          ? candidate.tokenCreatedAt
          : null,
      tokenCategories: Array.isArray(candidate.tokenCategories)
        ? candidate.tokenCategories.filter(
            (category): category is string => typeof category === "string",
          )
        : [],
      isTokenActive: Boolean(candidate.isTokenActive),
      tokenStatus:
        typeof candidate.tokenStatus === "string" ? candidate.tokenStatus : "",
      testContourStatus:
        typeof candidate.testContourStatus === "string"
          ? candidate.testContourStatus
          : "",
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
              shouldMaskSecret && "text-transparent caret-slate-900",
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

function displayTokenValue(value: string | null | undefined) {
  return value && value.trim() ? value : "—";
}

function displayStatusCode(value: number | null | undefined) {
  return typeof value === "number" ? String(value) : "—";
}

function TokenInfoItem({
  icon,
  label,
  value,
  monospace,
  copyable,
}: {
  icon: ReactNode;
  label: string;
  value: string | null | undefined;
  monospace?: boolean;
  copyable?: boolean;
}) {
  const normalizedValue = displayTokenValue(value);

  const handleCopy = async () => {
    if (!value) {
      return;
    }

    const copied = await copyTextToClipboard(value);
    if (copied) {
      toast.success(`${label} скопирован`);
    }
  };

  return (
    <div className="bg-white/86 min-w-0 rounded-[18px] border border-slate-200 p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.32)]">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
        <span className="text-violet-500">{icon}</span>
        <span className="min-w-0 truncate">{label}</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span
          className={cn(
            "min-w-0 break-words text-sm font-semibold text-slate-900",
            monospace && "font-mono text-[12px]",
          )}
        >
          {normalizedValue}
        </span>
        {copyable && value ? (
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 rounded-full border border-slate-200 bg-slate-50 p-1.5 text-slate-500 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
            aria-label={`Скопировать ${label.toLowerCase()}`}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function WildberriesTokenInfoCard({
  wildberries,
}: {
  wildberries: WildberriesState;
}) {
  const hasToken = Boolean(wildberries.id && !wildberries.isLoading);
  const categories = wildberries.tokenCategories.filter(Boolean);
  const statusTone = wildberries.isTokenActive
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : "border-slate-200 bg-slate-50 text-slate-600";

  return (
    <Card className="overflow-hidden rounded-[30px] border border-violet-100 bg-white/95 shadow-[0_30px_80px_-52px_rgba(88,28,135,0.34)]">
      <div className="border-b border-violet-100 bg-[radial-gradient(circle_at_top_left,_rgba(168,85,247,0.14),_transparent_52%),linear-gradient(180deg,rgba(250,245,255,0.96),rgba(255,255,255,0.98))] px-6 py-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">
              <Info className="h-3.5 w-3.5" />
              Wildberries
            </div>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Сведения о токене WB
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              После сохранения токена здесь видно, активен ли доступ Wildberries
              и какие разделы кабинета доступны для синхронизации.
            </p>
          </div>

          <div
            className={cn(
              "inline-flex w-fit items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em]",
              statusTone,
            )}
          >
            {wildberries.isTokenActive ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            {displayTokenValue(wildberries.tokenStatus)}
          </div>
        </div>
      </div>

      <div className="grid gap-4 bg-slate-50/70 p-4 sm:p-6 lg:grid-cols-2">
        <TokenInfoItem
          icon={<ShieldCheck className="h-4 w-4" />}
          label="Тип доступа"
          value={hasToken ? wildberries.tokenType : null}
        />
        <TokenInfoItem
          icon={<Store className="h-4 w-4" />}
          label="Тестовый контур"
          value={hasToken ? wildberries.testContourStatus : null}
        />
        <TokenInfoItem
          icon={<CalendarClock className="h-4 w-4" />}
          label="Создан"
          value={hasToken ? formatDateTime(wildberries.tokenCreatedAt) : null}
        />
        <TokenInfoItem
          icon={<CalendarClock className="h-4 w-4" />}
          label="Действует до"
          value={hasToken ? formatDateTime(wildberries.expiryDate) : null}
        />
        <TokenInfoItem
          icon={<LockKeyhole className="h-4 w-4" />}
          label="Уровень доступа"
          value={hasToken ? wildberries.accessLevel : null}
        />
        <TokenInfoItem
          icon={<Fingerprint className="h-4 w-4" />}
          label="Номер доступа"
          value={hasToken ? wildberries.wildberriesTokenId : null}
          monospace
          copyable
        />
        <TokenInfoItem
          icon={<UserRound className="h-4 w-4" />}
          label="ID продавца Wildberries"
          value={hasToken ? wildberries.wildberriesSellerId : null}
          monospace
          copyable
        />
        <div className="bg-white/86 rounded-[18px] border border-slate-200 p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.32)] lg:col-span-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            <Layers3 className="h-4 w-4 text-violet-500" />
            <span>Доступные разделы</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {hasToken && categories.length ? (
              categories.map((category) => (
                <span
                  key={category}
                  className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700"
                >
                  {category}
                </span>
              ))
            ) : (
              <span className="text-sm font-medium text-slate-500">—</span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

function AccessCheckStatusBadge({ isAvailable }: { isAvailable: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold",
        isAvailable
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-amber-200 bg-amber-50 text-amber-700",
      )}
    >
      {isAvailable ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <AlertTriangle className="h-3.5 w-3.5" />
      )}
      {isAvailable ? "Доступно" : "Нет доступа"}
    </span>
  );
}

function OzonAccessChecksTable({
  checks,
}: {
  checks: ApiKeyAccessCheckResponse[];
}) {
  if (!checks.length) {
    return (
      <div className="rounded-[18px] border border-slate-200 bg-white p-4 text-sm font-medium text-slate-500">
        Пока нет результата проверки доступов.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-slate-200 bg-white shadow-[0_18px_40px_-34px_rgba(15,23,42,0.32)]">
      <Table className="table-natural-width">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Раздел</TableHead>
            <TableHead>Проверка</TableHead>
            <TableHead>Статус</TableHead>
            <TableHead>Код</TableHead>
            <TableHead>Сообщение</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {checks.map((check, index) => (
            <TableRow
              key={`${check.section}-${check.endpoint}-${index}`}
              className={cn(
                !check.isAvailable && "bg-amber-50/60 hover:bg-amber-50",
              )}
            >
              <TableCell className="font-semibold text-slate-800">
                {displayTokenValue(check.section)}
              </TableCell>
              <TableCell className="max-w-[300px] font-mono text-xs text-slate-600">
                <span className="break-words">
                  {displayTokenValue(check.endpoint)}
                </span>
              </TableCell>
              <TableCell>
                <AccessCheckStatusBadge isAvailable={check.isAvailable} />
              </TableCell>
              <TableCell className="font-mono text-xs text-slate-600">
                {displayStatusCode(check.statusCode)}
              </TableCell>
              <TableCell className="max-w-[360px] text-sm text-slate-600">
                <span className="break-words">
                  {displayTokenValue(check.message)}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function OzonTokenInfoCard({
  ozonInfo,
  onRetry,
}: {
  ozonInfo: OzonInfoState;
  onRetry: () => void;
}) {
  const data = ozonInfo.data;
  const unavailableChecks =
    data?.accessChecks.filter((check) => !check.isAvailable) ?? [];
  const statusTone = ozonInfo.isLoading
    ? "border-blue-200 bg-blue-50 text-blue-700"
    : ozonInfo.error
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : ozonInfo.isMissing || !data
        ? "border-slate-200 bg-slate-50 text-slate-600"
        : data.isActive && unavailableChecks.length === 0
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-amber-200 bg-amber-50 text-amber-700";
  const statusLabel = ozonInfo.isLoading
    ? "Проверка"
    : ozonInfo.error
      ? "Ошибка"
      : ozonInfo.isMissing || !data
        ? "Не подключено"
        : data.isActive && unavailableChecks.length === 0
          ? "Доступно"
          : "Требует внимания";

  return (
    <Card className="overflow-hidden rounded-[30px] border border-blue-100 bg-white/95 shadow-[0_30px_80px_-52px_rgba(37,99,235,0.28)]">
      <div className="border-b border-blue-100 bg-[radial-gradient(circle_at_top_left,_rgba(37,99,235,0.14),_transparent_52%),linear-gradient(180deg,rgba(239,246,255,0.96),rgba(255,255,255,0.98))] px-6 py-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">
              <Info className="h-3.5 w-3.5" />
              Ozon
            </div>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Сведения об API-ключе Ozon
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Проверяем, активен ли API-ключ Ozon и какие разделы кабинета
              доступны для синхронизации.
            </p>
          </div>

          <div
            className={cn(
              "inline-flex w-fit items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em]",
              statusTone,
            )}
          >
            {ozonInfo.isLoading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : data?.isActive ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : ozonInfo.error ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            {statusLabel}
          </div>
        </div>
      </div>

      {ozonInfo.isLoading ? (
        <div className="bg-slate-50/70 p-4 sm:p-6">
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-[22px] border border-blue-100 bg-white text-center">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
            <div className="mt-4 text-base font-semibold text-slate-900">
              Проверяем доступ Ozon
            </div>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              Запрашиваем статус ключа и список доступных разделов.
            </p>
          </div>
        </div>
      ) : ozonInfo.error ? (
        <div className="bg-slate-50/70 p-4 sm:p-6">
          <div className="rounded-[22px] border border-rose-200 bg-rose-50 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-200 bg-white text-rose-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-base font-semibold text-rose-900">
                    Не удалось проверить Ozon
                  </h4>
                  <p className="mt-1 text-sm leading-6 text-rose-700">
                    {ozonInfo.error}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={onRetry}
                className="h-10 shrink-0 rounded-2xl border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Повторить
              </Button>
            </div>
          </div>
        </div>
      ) : ozonInfo.isMissing || !data ? (
        <div className="bg-slate-50/70 p-4 sm:p-6">
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-[22px] border border-slate-200 bg-white px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-700">
              <PlugZap className="h-5 w-5" />
            </div>
            <div className="mt-4 text-base font-semibold text-slate-900">
              API-ключ Ozon не подключен
            </div>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              Добавьте Client ID и API-ключ из кабинета Ozon Seller, чтобы
              подключить магазин и проверить доступы.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 bg-slate-50/70 p-4 sm:p-6 lg:grid-cols-2">
          <TokenInfoItem
            icon={<ShieldCheck className="h-4 w-4" />}
            label="Статус ключа"
            value={data.isActive ? "Активен" : "Не активен"}
          />
          <TokenInfoItem
            icon={<KeyRound className="h-4 w-4" />}
            label="Маска ключа"
            value={data.keyMask}
            monospace
          />
          <TokenInfoItem
            icon={<Store className="h-4 w-4" />}
            label="Client ID"
            value={data.clientId}
            monospace
            copyable
          />
          {data.name ? (
            <TokenInfoItem
              icon={<Info className="h-4 w-4" />}
              label="Название"
              value={data.name}
            />
          ) : null}
          {data.createdDate ? (
            <TokenInfoItem
              icon={<CalendarClock className="h-4 w-4" />}
              label="Создан"
              value={formatDateTime(data.createdDate)}
            />
          ) : null}
          <TokenInfoItem
            icon={<CalendarClock className="h-4 w-4" />}
            label="Последняя проверка"
            value={formatDateTime(data.checkedAt)}
          />
          <div className="bg-white/86 rounded-[18px] border border-slate-200 p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.32)] lg:col-span-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              <Layers3 className="h-4 w-4 text-blue-500" />
              <span>Доступные разделы</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.availableSections.length ? (
                data.availableSections.map((section) => (
                  <span
                    key={section}
                    className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
                  >
                    {section}
                  </span>
                ))
              ) : (
                <span className="text-sm font-medium text-slate-500">—</span>
              )}
            </div>
          </div>
          <div className="space-y-3 lg:col-span-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              <ListChecks className="h-4 w-4 text-blue-500" />
              <span>Проверка разделов</span>
            </div>
            <OzonAccessChecksTable checks={data.accessChecks} />
          </div>
        </div>
      )}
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
  const [ozonInfo, setOzonInfo] = useState<OzonInfoState>(() =>
    emptyOzonInfoState(),
  );

  const loadOzonInfo = useCallback(async () => {
    setOzonInfo((current) => ({
      ...current,
      isLoading: true,
      error: null,
    }));

    try {
      const result = await fetchOzonApiKeyInfo();

      if (result.status === "missing") {
        setOzonInfo({
          data: null,
          isLoading: false,
          isMissing: true,
          error: null,
        });
        return;
      }

      setOzonInfo({
        data: result.data,
        isLoading: false,
        isMissing: false,
        error: null,
      });
    } catch (error) {
      setOzonInfo({
        data: null,
        isLoading: false,
        isMissing: false,
        error:
          error instanceof Error
            ? error.message
            : "Не удалось проверить доступ Ozon",
      });
    }
  }, []);

  useEffect(() => {
    void loadOzonInfo();
  }, [loadOzonInfo]);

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

      const savedPayload = normalizeWildberriesPayload(await response.json());
      const savedAt = new Date().toISOString();

      setWildberries((current) => ({
        ...current,
        id: savedPayload?.id ?? current.id,
        name: savedPayload?.name ?? current.name,
        token: savedPayload?.token ?? current.token,
        expiryDate: savedPayload?.expiryDate ?? null,
        tokenType: savedPayload?.tokenType ?? null,
        tokenStatus: savedPayload?.tokenStatus ?? "",
        testContourStatus: savedPayload?.testContourStatus ?? "",
        tokenCreatedAt: savedPayload?.tokenCreatedAt ?? null,
        accessLevel: savedPayload?.accessLevel ?? null,
        wildberriesTokenId: savedPayload?.wildberriesTokenId ?? null,
        wildberriesSellerId: savedPayload?.wildberriesSellerId ?? null,
        tokenCategories: savedPayload?.tokenCategories ?? [],
        isTokenActive: Boolean(savedPayload?.isTokenActive),
        isSaving: false,
        lastSavedAt: savedAt,
      }));

      toast.success("Токен Wildberries сохранён");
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
      toast.success("Поля Wildberries очищены");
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

      toast.success("Токен Wildberries удалён");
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

      toast.success("Ключи Ozon сохранены");
      await loadOzon();
      await loadOzonInfo();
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
      setOzonInfo({
        data: null,
        isLoading: false,
        isMissing: true,
        error: null,
      });
      toast.success("Поля Ozon очищены");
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

      toast.success("Ключи Ozon удалены");
      setOzon({
        ...emptyOzonState(),
        isLoading: false,
      });
      setOzonInfo({
        data: null,
        isLoading: false,
        isMissing: true,
        error: null,
      });
    } catch (error) {
      setOzon((current) => ({ ...current, isSaving: false }));
      toast.error(
        error instanceof Error ? error.message : "Не удалось удалить ключ Ozon",
      );
    }
  }

  const ozonHasFormValues = Boolean(ozon.name && ozon.clientId && ozon.key);
  const ozonReady =
    ozonInfo.data?.isActive ?? (ozonInfo.isLoading && ozonHasFormValues);
  const ozonCardStatusLabel = ozonInfo.isLoading
    ? "Проверка"
    : ozonInfo.error
      ? "Ошибка проверки"
      : ozonInfo.isMissing
        ? "Не подключено"
        : ozonInfo.data?.isActive
          ? "Подключено"
          : ozonInfo.data
            ? "Требует внимания"
            : ozonHasFormValues
              ? "Заполнено"
              : "Не заполнено";
  const ozonCardStatusTone: VaultStatusTone = ozonInfo.isLoading
    ? "blue"
    : ozonInfo.error || (ozonInfo.data && !ozonInfo.data.isActive)
      ? "amber"
      : ozonInfo.data?.isActive
        ? "emerald"
        : "slate";

  const readyCount = [wildberries.name && wildberries.token, ozonReady].filter(
    Boolean,
  ).length;

  const statusLabel =
    readyCount === 2
      ? "Все магазины подключены"
      : readyCount === 1
        ? "Один магазин подключен"
        : "Нужно подключить магазины";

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
        title="Интеграция с маркетплейсами"
        description="Подключите ваши магазины на Wildberries и Ozon, чтобы настроить автоматическую синхронизацию товаров, цен, остатков и анализировать продажи в одном кабинете. Все данные передаются в зашифрованном виде и находятся в полной безопасности."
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
          description="Wildberries и Ozon."
          icon={<Cable className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Подключенные магазины"
          value={`${readyCount}/2`}
          description="Сколько кабинетов уже готовы к синхронизации."
          icon={<KeyRound className="h-5 w-5" />}
          tone="emerald"
        />
        <ReportMetricCard
          label="Проверка ключей"
          value="Сразу"
          description="После сохранения показываем статус доступа."
          icon={<RefreshCw className="h-5 w-5" />}
          tone="amber"
        />
        <ReportMetricCard
          label="Статус интеграций"
          value={statusLabel}
          description="Текущая готовность подключений."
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
              Ключи доступа к маркетплейсам
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Для Wildberries нужен токен WB. Для Ozon укажите Client ID и
              API-ключ, созданные в кабинете Ozon Seller.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Данные защищены
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="space-y-6">
            <VaultCard
              badge="Wildberries"
              title="Wildberries"
              description="Для подключения магазина вставьте токен доступа Wildberries из кабинета партнера."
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
              tags={["Токен WB"]}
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
                  label: "Токен WB",
                  value: wildberries.token,
                  placeholder: "API-токен Wildberries",
                  helper:
                    "Введите API-токен, полученный в личном кабинете партнера Wildberries (с правами на чтение/запись).",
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
              saveLabel="Сохранить ключи"
              isBusy={wildberries.isLoading || wildberries.isSaving}
              disableSave={!wildberries.name || !wildberries.token}
              onSave={handleSaveWildberries}
              onDelete={handleDeleteWildberries}
            />

            <WildberriesTokenInfoCard wildberries={wildberries} />
          </div>

          <div className="space-y-6">
            <VaultCard
              badge="Ozon"
              title="Ozon"
              description="Введите Client ID и API-ключ, созданные в кабинете Ozon Seller."
              logo="OZ"
              logoClassName="bg-[#2563eb] text-white"
              statusLabel={ozonCardStatusLabel}
              statusTone={ozonCardStatusTone}
              tags={["Client ID", "API-ключ Ozon"]}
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
                  label: "Client ID Ozon",
                  value: ozon.clientId,
                  placeholder: "Client ID из Ozon Seller",
                  helper:
                    "Введите Client ID, созданный в кабинете Ozon Seller.",
                  onChange: (value) =>
                    setOzon((current) => ({ ...current, clientId: value })),
                  monospace: true,
                },
                {
                  id: "ozon-key",
                  label: "API-ключ Ozon",
                  value: ozon.key,
                  placeholder: "API-ключ из Ozon Seller",
                  helper:
                    "Введите Client ID и API-ключ, созданные в кабинете Ozon Seller.",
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
              saveLabel="Сохранить ключи"
              isBusy={ozon.isLoading || ozon.isSaving}
              disableSave={!ozon.name || !ozon.clientId || !ozon.key}
              onSave={handleSaveOzon}
              onDelete={handleDeleteOzon}
            />

            <OzonTokenInfoCard ozonInfo={ozonInfo} onRetry={loadOzonInfo} />
          </div>
        </div>
      </section>
    </motion.div>
  );
}
