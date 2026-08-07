"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  FileText,
  ListTree,
  Loader2,
  PlayCircle,
  PlugZap,
  RefreshCw,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Unplug,
} from "lucide-react";
import { toast } from "sonner";

import { ReportHero, ReportPill } from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
  getOneCBalances,
  getOneCEntries,
  getOneCErrors,
  getOneCIntegrationStatus,
  getOneCSyncHistory,
  getOneCSyncStatus,
  getStoredOneCChartOfAccounts,
  getStoredOneCOrganizations,
  refreshOneCChartOfAccounts,
  refreshOneCOrganizations,
  retryOneCSync,
  saveOneCAccountSettings,
  startOneCSync,
  testOneCIntegrationConnection,
  type OneCAccount,
  type OneCAccountSelection,
  type OneCAuthType,
  type OneCBalanceRow,
  type OneCEntryRow,
  type OneCErrorRow,
  type OneCIntegrationConfigPayload,
  type OneCIntegrationStatusResponse,
  type OneCOrganization,
  type OneCSyncSession,
} from "@/lib/oneCIntegrationApi";
import { cn } from "@/lib/utils";

type FormState = {
  baseUrl: string;
  statementsPath: string;
  organizationsPath: string;
  chartOfAccountsPath: string;
  entriesPath: string;
  documentsPath: string;
  balancesPath: string;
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
  defaultLookbackDays: string;
  defaultLimit: string;
  syncIntervalMinutes: string;
  organizationExternalId: string;
  syncPeriodStart: string;
  syncPeriodEnd: string;
  autoSyncEnabled: boolean;
};

type ViewTab = "entries" | "balances" | "errors";
type OneCDataTypeKey = Extract<
  keyof OneCAccountSelection,
  | "loadEntries"
  | "loadDocuments"
  | "loadBalances"
  | "loadTurnovers"
  | "loadSubconto"
  | "loadCounterparties"
  | "loadContracts"
  | "loadCurrencyData"
  | "loadQuantityData"
>;

const ONE_C_DATA_TYPE_OPTIONS: Array<{
  key: OneCDataTypeKey;
  label: string;
}> = [
  { key: "loadEntries", label: "Проводки" },
  { key: "loadDocuments", label: "Документы" },
  { key: "loadBalances", label: "Остатки" },
  { key: "loadTurnovers", label: "Обороты" },
  { key: "loadSubconto", label: "Субконто" },
  { key: "loadCounterparties", label: "Контрагенты" },
  { key: "loadContracts", label: "Договоры" },
  { key: "loadCurrencyData", label: "Валютные данные" },
  { key: "loadQuantityData", label: "Количественные данные" },
];

const DEFAULT_ONE_C_DATA_TYPES: Record<OneCDataTypeKey, boolean> = {
  loadEntries: true,
  loadDocuments: true,
  loadBalances: true,
  loadTurnovers: true,
  loadSubconto: true,
  loadCounterparties: true,
  loadContracts: true,
  loadCurrencyData: true,
  loadQuantityData: true,
};

const DEFAULT_FORM: FormState = {
  baseUrl: "",
  statementsPath: "/hs/fintandem/operations",
  organizationsPath: "Catalog_Организации",
  chartOfAccountsPath: "ChartOfAccounts_Хозрасчетный",
  entriesPath: "AccountingRegister_Хозрасчетный",
  documentsPath: "Document_ОперацияБух",
  balancesPath: "AccountingRegister_Хозрасчетный",
  authType: "basic",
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
  defaultLookbackDays: "30",
  defaultLimit: "1000",
  syncIntervalMinutes: "60",
  organizationExternalId: "",
  syncPeriodStart: startOfCurrentMonth(),
  syncPeriodEnd: today(),
  autoSyncEnabled: false,
};

const PRESETS = [
  { id: "cash", name: "Денежные средства", codes: ["50", "51", "52", "55", "57"] },
  {
    id: "cash-settlements",
    name: "Деньги и взаиморасчеты",
    codes: ["50", "51", "52", "55", "57", "60", "62", "66", "67", "71", "76"],
  },
  {
    id: "trade",
    name: "Торговля",
    codes: ["10", "19", "41", "42", "44", "45", "50", "51", "52", "57", "60", "62", "76", "90", "91"],
  },
  {
    id: "marketplaces",
    name: "Маркетплейсы",
    codes: ["19", "41", "42", "44", "45", "51", "52", "57", "60", "62", "76", "90", "91", "99"],
  },
  {
    id: "production",
    name: "Производство",
    codes: ["10", "20", "21", "23", "25", "26", "28", "40", "43", "44", "60", "62", "90", "91"],
  },
  { id: "tax-payroll", name: "Налоги и зарплата", codes: ["68", "69", "70", "71", "73", "76"] },
  { id: "full", name: "Полный учет", codes: [] },
];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function startOfCurrentMonth() {
  const date = new Date();
  date.setDate(1);
  return date.toISOString().slice(0, 10);
}

function formatDate(value?: string | null) {
  if (!value) {
    return "Не указано";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Не указано"
    : new Intl.DateTimeFormat("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
}

function formatMoney(value?: number | null) {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value ?? 0);
}

function isRunning(session?: OneCSyncSession | null) {
  return session?.status === "Pending" || session?.status === "Running";
}

function normalizeForm(status: OneCIntegrationStatusResponse | null): FormState {
  if (!status) {
    return DEFAULT_FORM;
  }

  return {
    ...DEFAULT_FORM,
    baseUrl: status.baseUrl ?? "",
    statementsPath: status.statementsPath ?? DEFAULT_FORM.statementsPath,
    organizationsPath: status.organizationsPath ?? DEFAULT_FORM.organizationsPath,
    chartOfAccountsPath:
      status.chartOfAccountsPath ?? DEFAULT_FORM.chartOfAccountsPath,
    entriesPath: status.entriesPath ?? DEFAULT_FORM.entriesPath,
    documentsPath: status.documentsPath ?? DEFAULT_FORM.documentsPath,
    balancesPath: status.balancesPath ?? DEFAULT_FORM.balancesPath,
    authType: status.authType ?? DEFAULT_FORM.authType,
    apiKeyHeaderName: status.apiKeyHeaderName ?? DEFAULT_FORM.apiKeyHeaderName,
    username: status.username ?? "",
    defaultLookbackDays: String(status.defaultLookbackDays ?? 30),
    defaultLimit: String(status.defaultLimit ?? 1000),
    syncIntervalMinutes: String(status.syncIntervalMinutes ?? 60),
    organizationExternalId: status.organizationExternalId ?? "",
    syncPeriodStart:
      status.syncPeriodStart?.slice(0, 10) ?? DEFAULT_FORM.syncPeriodStart,
    syncPeriodEnd: status.syncPeriodEnd?.slice(0, 10) ?? DEFAULT_FORM.syncPeriodEnd,
    autoSyncEnabled: Boolean(status.autoSyncEnabled),
  };
}

function numberOrUndefined(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

const EMPTY_ONE_C_GUID = /^0{8}-0{4}-0{4}-0{4}-0{12}$/i;

function normalizeOneCExternalId(value?: string | null) {
  return value?.trim() ?? "";
}

function isMissingOneCParent(value?: string | null) {
  const normalized = normalizeOneCExternalId(value);
  return !normalized || EMPTY_ONE_C_GUID.test(normalized);
}

function getAccountNodeId(account: OneCAccount) {
  return normalizeOneCExternalId(account.externalId);
}

function getStoredSelection(accounts: OneCAccount[]) {
  const nextSelection: Record<string, OneCAccountSelection> = {};

  for (const account of accounts) {
    if (account.selection?.isEnabled) {
      nextSelection[account.externalId] = account.selection;
    }
  }

  return nextSelection;
}

function getDefaultSelection(
  accounts: OneCAccount[],
  periodStart: string,
  dataTypes: Record<OneCDataTypeKey, boolean>,
) {
  return Object.fromEntries(
    accounts
      .filter((account) => account.canBeSelected)
      .map((account) => [
        account.externalId,
        defaultSelection(account, periodStart, dataTypes),
      ]),
  ) as Record<string, OneCAccountSelection>;
}

function getStoredOrDefaultSelection(
  accounts: OneCAccount[],
  periodStart: string,
  dataTypes: Record<OneCDataTypeKey, boolean>,
) {
  const storedSelection = getStoredSelection(accounts);
  return Object.keys(storedSelection).length > 0
    ? storedSelection
    : getDefaultSelection(accounts, periodStart, dataTypes);
}

function getDataTypeSettings(accounts: OneCAccount[]) {
  const selected = accounts
    .map((account) => account.selection)
    .filter((item): item is OneCAccountSelection => Boolean(item?.isEnabled));

  if (!selected.length) {
    return DEFAULT_ONE_C_DATA_TYPES;
  }

  const dataTypes = Object.fromEntries(
    ONE_C_DATA_TYPE_OPTIONS.map(({ key }) => [
      key,
      selected.some((item) => Boolean(item[key])),
    ]),
  ) as Record<OneCDataTypeKey, boolean>;

  return Object.values(dataTypes).some(Boolean)
    ? dataTypes
    : DEFAULT_ONE_C_DATA_TYPES;
}

function getInitialExpandedAccounts(accounts: OneCAccount[]) {
  return Object.fromEntries(
    accounts
      .filter((account) => account.isGroup || account.level <= 1)
      .map((account) => [account.externalId, true]),
  );
}

function defaultSelection(
  account: OneCAccount,
  periodStart: string,
  dataTypes: Record<OneCDataTypeKey, boolean> = DEFAULT_ONE_C_DATA_TYPES,
): OneCAccountSelection {
  return {
    accountExternalId: account.externalId,
    accountCode: account.code,
    isEnabled: true,
    includeChildren: true,
    autoIncludeNewChildren: true,
    notifyAboutNewChildren: true,
    loadEntries: dataTypes.loadEntries,
    loadDocuments: dataTypes.loadDocuments,
    loadBalances: dataTypes.loadBalances,
    loadTurnovers: dataTypes.loadTurnovers,
    loadSubconto: dataTypes.loadSubconto,
    loadCounterparties: dataTypes.loadCounterparties,
    loadContracts: dataTypes.loadContracts,
    loadNomenclature: false,
    loadDepartments: false,
    loadCurrencyData: dataTypes.loadCurrencyData && account.hasCurrencyAccounting,
    loadQuantityData: dataTypes.loadQuantityData && account.hasQuantityAccounting,
    loadFrom: periodStart,
    useInJournal: true,
    useInCashFlow: ["50", "51", "52", "55"].some((code) =>
      account.code.startsWith(code),
    ),
    useInProfitAndLoss: ["20", "23", "25", "26", "44", "90", "91", "99"].some(
      (code) => account.code.startsWith(code),
    ),
    useInBalance: true,
    useInReceivables: account.code.startsWith("62"),
    useInPayables: account.code.startsWith("60"),
  };
}

function Panel({
  title,
  icon,
  children,
  action,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            {icon}
          </div>
          <h2 className="min-w-0 break-words text-base font-semibold text-slate-950">
            {title}
          </h2>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  name,
  autoComplete = "off",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  name?: string;
  autoComplete?: string;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-xs font-semibold text-slate-700">{label}</Label>
      <Input
        name={name}
        value={value}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        data-1p-ignore="true"
        data-form-type="other"
        data-lpignore="true"
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-lg border-slate-200 bg-white"
      />
    </div>
  );
}

export default function OneCIntegrationPage() {
  const [status, setStatus] = useState<OneCIntegrationStatusResponse | null>(null);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [organizations, setOrganizations] = useState<OneCOrganization[]>([]);
  const [accounts, setAccounts] = useState<OneCAccount[]>([]);
  const [selection, setSelection] = useState<Record<string, OneCAccountSelection>>({});
  const [dataTypeSettings, setDataTypeSettings] = useState(DEFAULT_ONE_C_DATA_TYPES);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [accountSearch, setAccountSearch] = useState("");
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>("entries");
  const [syncSession, setSyncSession] = useState<OneCSyncSession | null>(null);
  const [history, setHistory] = useState<OneCSyncSession[]>([]);
  const [entries, setEntries] = useState<OneCEntryRow[]>([]);
  const [balances, setBalances] = useState<OneCBalanceRow[]>([]);
  const [errors, setErrors] = useState<OneCErrorRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [showAdvancedPaths, setShowAdvancedPaths] = useState(false);

  const connected = Boolean(status?.connected);
  const selectedCount = Object.values(selection).filter((item) => item.isEnabled).length;
  const currentOrganization = organizations.find(
    (item) => item.externalId === form.organizationExternalId,
  );

  const accountIds = useMemo(
    () => new Set(accounts.map((account) => getAccountNodeId(account))),
    [accounts],
  );

  const roots = useMemo(() => {
    const visibleRoots = accounts.filter((account) => {
      const parentId = normalizeOneCExternalId(account.parentExternalId);
      return (
        isMissingOneCParent(parentId) ||
        !accountIds.has(parentId) ||
        parentId === getAccountNodeId(account)
      );
    });

    if (visibleRoots.length > 0 || accounts.length === 0) {
      return visibleRoots;
    }

    const minLevel = Math.min(...accounts.map((account) => account.level));
    return accounts.filter((account) => account.level === minLevel);
  }, [accountIds, accounts]);

  const childrenByParent = useMemo(() => {
    const result = new Map<string, OneCAccount[]>();

    for (const account of accounts) {
      const parentId = normalizeOneCExternalId(account.parentExternalId);

      if (
        isMissingOneCParent(parentId) ||
        !accountIds.has(parentId) ||
        parentId === getAccountNodeId(account)
      ) {
        continue;
      }

      const list = result.get(parentId) ?? [];
      list.push(account);
      result.set(parentId, list);
    }

    return result;
  }, [accountIds, accounts]);

  const loadStatus = useCallback(async () => {
    const payload = await getOneCIntegrationStatus();
    setStatus(payload);
    setForm(normalizeForm(payload));
    setSyncSession(payload.activeSync ?? null);
  }, []);

  const reloadDataViews = useCallback(async () => {
    if (!connected) {
      return;
    }

    setDataLoading(true);
    try {
      const [nextHistory, nextEntries, nextBalances, nextErrors] =
        await Promise.all([
          getOneCSyncHistory(10),
          getOneCEntries({ pageSize: 20 }),
          getOneCBalances({ pageSize: 20 }),
          getOneCErrors({ pageSize: 20 }),
        ]);

      setHistory(nextHistory);
      setEntries(nextEntries.items);
      setBalances(nextBalances.items);
      setErrors(nextErrors.items);
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось обновить данные 1С."));
    } finally {
      setDataLoading(false);
    }
  }, [connected]);

  useEffect(() => {
    void loadStatus().catch((error) => {
      toast.error(getErrorMessage(error, "Не удалось получить статус 1С."));
    });
  }, [loadStatus]);

  useEffect(() => {
    if (!connected) {
      return;
    }

    const controller = new AbortController();

    void getStoredOneCOrganizations(controller.signal)
      .then(setOrganizations)
      .catch(() => undefined);

    void reloadDataViews();

    return () => controller.abort();
  }, [connected, reloadDataViews]);

  useEffect(() => {
    if (!connected || !form.organizationExternalId) {
      return;
    }

    const controller = new AbortController();

    void getStoredOneCChartOfAccounts(form.organizationExternalId, controller.signal)
      .then((items) => {
        const nextDataTypeSettings = getDataTypeSettings(items);
        setAccounts(items);
        setDataTypeSettings(nextDataTypeSettings);
        setSelection(
          getStoredOrDefaultSelection(
            items,
            form.syncPeriodStart,
            nextDataTypeSettings,
          ),
        );
        setExpanded(getInitialExpandedAccounts(items));
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [connected, form.organizationExternalId, form.syncPeriodStart]);

  useEffect(() => {
    if (!syncSession || !isRunning(syncSession)) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setInterval(() => {
      void getOneCSyncStatus(syncSession.id, controller.signal)
        .then((next) => {
          setSyncSession(next);
          if (!isRunning(next)) {
            void reloadDataViews();
          }
        })
        .catch(() => undefined);
    }, 2500);

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [reloadDataViews, syncSession]);

  const updateForm = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const buildPayload = (): OneCIntegrationConfigPayload | null => {
    if (!form.baseUrl.trim()) {
      toast.error("Укажите URL опубликованного HTTP-сервиса 1С.");
      return null;
    }

    return {
      baseUrl: form.baseUrl.trim(),
      statementsPath: form.statementsPath,
      organizationsPath: form.organizationsPath,
      chartOfAccountsPath: form.chartOfAccountsPath,
      entriesPath: form.entriesPath,
      documentsPath: form.documentsPath,
      balancesPath: form.balancesPath,
      authType: form.authType,
      apiKeyHeaderName: form.apiKeyHeaderName,
      apiKey: form.apiKey || undefined,
      bearerToken: form.bearerToken || undefined,
      username: form.username || undefined,
      password: form.password || undefined,
      fromQueryName: form.fromQueryName,
      toQueryName: form.toQueryName,
      limitQueryName: form.limitQueryName,
      accountsQueryName: form.accountsQueryName,
      dateFormat: form.dateFormat,
      accountNumbers: [],
      defaultLookbackDays: numberOrUndefined(form.defaultLookbackDays),
      defaultLimit: numberOrUndefined(form.defaultLimit),
      syncIntervalMinutes: numberOrUndefined(form.syncIntervalMinutes),
      organizationExternalId: form.organizationExternalId || undefined,
      organizationName: currentOrganization?.name,
      syncPeriodStart: form.syncPeriodStart,
      syncPeriodEnd: form.syncPeriodEnd,
      autoSyncEnabled: form.autoSyncEnabled,
    };
  };

  const handleTest = async () => {
    const payload = buildPayload();
    if (!payload) {
      return;
    }

    setLoading(true);
    try {
      await testOneCIntegrationConnection(payload);
      toast.success("Подключение к 1С проверено.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось проверить подключение."));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConnection = async () => {
    const payload = buildPayload();
    if (!payload) {
      return;
    }

    setLoading(true);
    try {
      const response = await connectOneCIntegration(payload);
      setStatus(response.status ?? null);
      toast.success("Подключение 1С сохранено.");
      await loadStatus();
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось сохранить подключение."));
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshOrganizations = async () => {
    setLoading(true);
    try {
      const items = await refreshOneCOrganizations();
      setOrganizations(items);
      toast.success(`Организаций загружено: ${items.length}.`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось получить организации."));
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshAccounts = async () => {
    if (!form.organizationExternalId) {
      toast.error("Выберите организацию 1С.");
      return;
    }

    setLoading(true);
    try {
      const items = await refreshOneCChartOfAccounts(form.organizationExternalId);
      const nextDataTypeSettings = getDataTypeSettings(items);
      setAccounts(items);
      setDataTypeSettings(nextDataTypeSettings);
      setSelection(
        getStoredOrDefaultSelection(
          items,
          form.syncPeriodStart,
          nextDataTypeSettings,
        ),
      );
      setExpanded(getInitialExpandedAccounts(items));
      toast.success(`Счетов загружено: ${items.length}.`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось получить план счетов."));
    } finally {
      setLoading(false);
    }
  };

  const collectWithChildren = useCallback(
    (account: OneCAccount, visited = new Set<string>()): OneCAccount[] => {
      const accountId = getAccountNodeId(account);

      if (visited.has(accountId)) {
        return [];
      }

      visited.add(accountId);
      const children = childrenByParent.get(accountId) ?? [];
      return [account, ...children.flatMap((child) => collectWithChildren(child, visited))];
    },
    [childrenByParent],
  );

  const toggleAccount = (account: OneCAccount) => {
    const current = selection[account.externalId]?.isEnabled ?? false;
    const affected = collectWithChildren(account);

    setSelection((previous) => {
      const next = { ...previous };

      for (const item of affected) {
        if (current) {
          delete next[item.externalId];
        } else {
          next[item.externalId] =
            previous[item.externalId] ?? defaultSelection(item, form.syncPeriodStart, dataTypeSettings);
        }
      }

      return next;
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = PRESETS.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }

    const next: Record<string, OneCAccountSelection> = {};
    const isFull = preset.id === "full";

    for (const account of accounts) {
      const matched =
        isFull ||
        preset.codes.some(
          (code) => account.code === code || account.code.startsWith(`${code}.`),
        );

      if (matched && account.canBeSelected) {
        next[account.externalId] = defaultSelection(account, form.syncPeriodStart, dataTypeSettings);
      }
    }

    setSelection(next);
    toast.success(`Пресет применен: ${preset.name}.`);
  };

  const saveSettings = async () => {
    if (!form.organizationExternalId) {
      toast.error("Выберите организацию 1С.");
      return;
    }

    const selectedAccounts = Object.values(selection).filter((item) => item.isEnabled);
    const defaultAccounts = Object.values(
      getDefaultSelection(accounts, form.syncPeriodStart, dataTypeSettings),
    );
    const accountsForSettings = selectedAccounts.length
      ? selectedAccounts
      : defaultAccounts;

    setLoading(true);
    try {
      const response = await saveOneCAccountSettings({
        organizationExternalId: form.organizationExternalId,
        periodStart: form.syncPeriodStart,
        periodEnd: form.syncPeriodEnd,
        autoSyncEnabled: form.autoSyncEnabled,
        syncIntervalMinutes: numberOrUndefined(form.syncIntervalMinutes),
        accounts: accountsForSettings,
      });
      if (!selectedAccounts.length && accountsForSettings.length) {
        setSelection(
          Object.fromEntries(
            accountsForSettings.map((item) => [item.accountExternalId, item]),
          ),
        );
      }
      toast.success(`Настройки сохранены. Счетов выбрано: ${response.selectedAccounts}.`);
      await loadStatus();
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось сохранить настройки счетов."));
    } finally {
      setLoading(false);
    }
  };

  const startSync = async () => {
    if (!form.organizationExternalId) {
      toast.error("Выберите организацию 1С.");
      return;
    }

    const selectedAccounts = Object.values(selection).filter((item) => item.isEnabled);
    const accountsForSync = selectedAccounts.length
      ? selectedAccounts
      : accounts
          .filter((account) => account.canBeSelected)
          .map((account) =>
            defaultSelection(account, form.syncPeriodStart, dataTypeSettings),
          );

    if (!accountsForSync.length) {
      toast.error("Загрузите план счетов 1С перед синхронизацией.");
      return;
    }

    setLoading(true);
    try {
      await saveOneCAccountSettings({
        organizationExternalId: form.organizationExternalId,
        periodStart: form.syncPeriodStart,
        periodEnd: form.syncPeriodEnd,
        autoSyncEnabled: form.autoSyncEnabled,
        syncIntervalMinutes: numberOrUndefined(form.syncIntervalMinutes),
        accounts: accountsForSync,
      });
      const session = await startOneCSync({
        organizationExternalId: form.organizationExternalId,
        dateFrom: form.syncPeriodStart,
        dateTo: form.syncPeriodEnd,
        accountCodes: accountsForSync.map((item) => item.accountCode),
      });
      if (!selectedAccounts.length) {
        setSelection(
          Object.fromEntries(
            accountsForSync.map((item) => [item.accountExternalId, item]),
          ),
        );
      }
      setSyncSession(session);
      toast.success("Синхронизация 1С запущена.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось запустить синхронизацию."));
    } finally {
      setLoading(false);
    }
  };

  const disconnect = async () => {
    setLoading(true);
    try {
      await disconnectOneCIntegration();
      setStatus(null);
      setOrganizations([]);
      setAccounts([]);
      setSelection({});
      setDataTypeSettings(DEFAULT_ONE_C_DATA_TYPES);
      setSyncSession(null);
      setForm(DEFAULT_FORM);
      toast.success("Интеграция 1С отключена.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось отключить интеграцию."));
    } finally {
      setLoading(false);
    }
  };

  const accountMatches = (account: OneCAccount): boolean => {
    const query = accountSearch.trim().toLowerCase();
    const selected = Boolean(selection[account.externalId]?.isEnabled);

    if (selectedOnly && !selected) {
      return false;
    }

    if (!query) {
      return true;
    }

    return (
      account.code.toLowerCase().includes(query) ||
      account.name.toLowerCase().includes(query) ||
      (account.fullName ?? "").toLowerCase().includes(query)
    );
  };

  const hasVisibleDescendant = (
    account: OneCAccount,
    visited = new Set<string>(),
  ): boolean => {
    const accountId = getAccountNodeId(account);

    if (visited.has(accountId)) {
      return false;
    }

    visited.add(accountId);
    return (childrenByParent.get(accountId) ?? []).some(
      (child) => accountMatches(child) || hasVisibleDescendant(child, visited),
    );
  };

  const renderAccount = (account: OneCAccount, depth = 0, visited = new Set<string>()) => {
    const accountId = getAccountNodeId(account);

    if (visited.has(accountId)) {
      return null;
    }

    const nextVisited = new Set(visited);
    nextVisited.add(accountId);

    if (!accountMatches(account) && !hasVisibleDescendant(account, visited)) {
      return null;
    }

    const children = childrenByParent.get(accountId) ?? [];
    const hasChildren = children.length > 0;
    const checked = Boolean(selection[account.externalId]?.isEnabled);
    const partial = !checked && children.some((child) => selection[child.externalId]?.isEnabled);

    return (
      <div key={account.externalId}>
        <div
          className={cn(
            "grid min-h-10 grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-slate-100 px-2 py-1.5 text-sm",
            checked && "bg-blue-50/70",
          )}
          style={{ paddingLeft: `${8 + depth * 18}px` }}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={!hasChildren}
            onClick={() =>
              setExpanded((current) => ({
                ...current,
                [account.externalId]: !current[account.externalId],
              }))
            }
            className="h-7 w-7 rounded-md text-slate-500"
          >
            {hasChildren ? (
              expanded[account.externalId] ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )
            ) : null}
          </Button>
          <Checkbox
            checked={partial ? "indeterminate" : checked}
            onCheckedChange={() => toggleAccount(account)}
            aria-label={`Выбрать счет ${account.code}`}
          />
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-950">
                {account.code}
              </span>
              <span className="min-w-0 break-words text-slate-800">{account.name}</span>
            </div>
            {account.subcontoTypes.length ? (
              <div className="mt-1 truncate text-xs text-slate-500">
                {account.subcontoTypes.map((item) => item.name).join(", ")}
              </div>
            ) : null}
          </div>
          <div className="flex justify-end gap-1">
            {account.hasCurrencyAccounting ? (
              <Badge variant="outline" className="rounded-md text-[10px]">
                Вал.
              </Badge>
            ) : null}
            {account.hasQuantityAccounting ? (
              <Badge variant="outline" className="rounded-md text-[10px]">
                Кол.
              </Badge>
            ) : null}
          </div>
        </div>
        {hasChildren && expanded[account.externalId]
          ? children.map((child) => renderAccount(child, depth + 1, nextVisited))
          : null}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 px-3 py-4 text-slate-950 sm:px-5 lg:px-6">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-4">
        <ReportHero
          eyebrow="Интеграции"
          title="1С"
          description="Подключение опубликованного HTTP-сервиса 1С, выбор организации, рабочего плана счетов и фоновая синхронизация бухгалтерских данных."
          pills={
            <>
              <ReportPill
                icon={connected ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                label={connected ? "Подключено" : "Не подключено"}
                accent={connected ? "emerald" : "amber"}
              />
              <ReportPill
                icon={<ListTree className="h-3.5 w-3.5" />}
                label={`Счетов выбрано: ${selectedCount}`}
              />
              <ReportPill
                icon={<Database className="h-3.5 w-3.5" />}
                label={syncSession ? `${syncSession.status}: ${syncSession.percent}%` : "Синхронизация не запущена"}
              />
            </>
          }
        />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
          <div className="flex flex-col gap-4">
            <Panel title="Подключение" icon={<PlugZap className="h-5 w-5" />}>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div className="md:col-span-2 xl:col-span-3">
                  <Field label="URL сервиса 1С" value={form.baseUrl} onChange={(value) => updateForm("baseUrl", value)} placeholder="https://1c.example.com/base" />
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdvancedPaths((value) => !value)}
                  className="h-8 px-2 text-slate-700"
                >
                  {showAdvancedPaths ? <ChevronDown className="mr-2 h-4 w-4" /> : <ChevronRight className="mr-2 h-4 w-4" />}
                  Расширенные пути 1С
                </Button>

                {showAdvancedPaths ? (
                  <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    <Field label="Организации" value={form.organizationsPath} onChange={(value) => updateForm("organizationsPath", value)} />
                    <Field label="План счетов" value={form.chartOfAccountsPath} onChange={(value) => updateForm("chartOfAccountsPath", value)} />
                    <Field label="Проводки" value={form.entriesPath} onChange={(value) => updateForm("entriesPath", value)} />
                    <Field label="Документы" value={form.documentsPath} onChange={(value) => updateForm("documentsPath", value)} />
                    <Field label="Остатки и обороты" value={form.balancesPath} onChange={(value) => updateForm("balancesPath", value)} />
                  </div>
                ) : null}
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-700">Авторизация</Label>
                  <Select value={form.authType} onValueChange={(value) => updateForm("authType", value as OneCAuthType)}>
                    <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Без авторизации</SelectItem>
                      <SelectItem value="apiKey">API key</SelectItem>
                      <SelectItem value="bearer">Bearer token</SelectItem>
                      <SelectItem value="basic">Basic auth</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {form.authType === "apiKey" ? (
                  <>
                    <Field label="Header API key" value={form.apiKeyHeaderName} onChange={(value) => updateForm("apiKeyHeaderName", value)} />
                    <Field label={status?.hasApiKey ? "Новый API key" : "API key"} value={form.apiKey} onChange={(value) => updateForm("apiKey", value)} />
                  </>
                ) : null}
                {form.authType === "bearer" ? (
                  <Field label={status?.hasBearerToken ? "Новый bearer token" : "Bearer token"} value={form.bearerToken} onChange={(value) => updateForm("bearerToken", value)} />
                ) : null}
                {form.authType === "basic" ? (
                  <>
                    <Field
                      label="Логин REST-пользователя 1С"
                      value={form.username}
                      onChange={(value) => updateForm("username", value)}
                      name="onec-rest-user-id"
                      autoComplete="off"
                    />
                    <Field
                      label={status?.hasPassword ? "Новый пароль REST-пользователя 1С" : "Пароль REST-пользователя 1С"}
                      value={form.password}
                      onChange={(value) => updateForm("password", value)}
                      type="password"
                      name="onec-rest-secret-value"
                      autoComplete="new-password"
                    />
                  </>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={handleTest} disabled={loading}>
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlugZap className="mr-2 h-4 w-4" />}
                  Проверить
                </Button>
                <Button type="button" onClick={handleSaveConnection} disabled={loading}>
                  <Save className="mr-2 h-4 w-4" />
                  Сохранить подключение
                </Button>
                <Button type="button" variant="outline" onClick={disconnect} disabled={loading || !connected} className="border-rose-200 text-rose-700 hover:bg-rose-50">
                  <Unplug className="mr-2 h-4 w-4" />
                  Отключить
                </Button>
              </div>
            </Panel>

            <Panel
              title="Организация и план счетов"
              icon={<Building2 className="h-5 w-5" />}
              action={
                <Button type="button" variant="outline" size="sm" onClick={handleRefreshOrganizations} disabled={!connected || loading}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Организации
                </Button>
              }
            >
              <div className="grid gap-3 lg:grid-cols-[minmax(0,360px)_1fr]">
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-slate-700">Организация 1С</Label>
                    <Select
                      value={form.organizationExternalId || undefined}
                      onValueChange={(value) => updateForm("organizationExternalId", value)}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white">
                        <SelectValue placeholder="Выберите организацию" />
                      </SelectTrigger>
                      <SelectContent>
                        {organizations.map((organization) => (
                          <SelectItem key={organization.externalId} value={organization.externalId}>
                            {organization.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                    <Field label="Период с" value={form.syncPeriodStart} onChange={(value) => updateForm("syncPeriodStart", value)} type="date" />
                    <Field label="Период по" value={form.syncPeriodEnd} onChange={(value) => updateForm("syncPeriodEnd", value)} type="date" />
                    <Field label="Лимит пакета" value={form.defaultLimit} onChange={(value) => updateForm("defaultLimit", value)} type="number" />
                    <Field label="Автосинхронизация, мин." value={form.syncIntervalMinutes} onChange={(value) => updateForm("syncIntervalMinutes", value)} type="number" />
                  </div>

                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <Checkbox
                      checked={form.autoSyncEnabled}
                      onCheckedChange={(value) => updateForm("autoSyncEnabled", Boolean(value))}
                    />
                    Автоматическая синхронизация
                  </label>

                  <Button type="button" onClick={handleRefreshAccounts} disabled={!connected || !form.organizationExternalId || loading} className="w-full">
                    <ListTree className="mr-2 h-4 w-4" />
                    Загрузить план счетов
                  </Button>
                </div>

                <div className="min-w-0 rounded-lg border border-slate-200 bg-white">
                  <div className="grid gap-2 border-b border-slate-200 p-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={accountSearch}
                        onChange={(event) => setAccountSearch(event.target.value)}
                        placeholder="Поиск по коду или названию"
                        className="h-10 rounded-lg border-slate-200 pl-9"
                      />
                    </div>
                    <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm">
                      <Checkbox checked={selectedOnly} onCheckedChange={(value) => setSelectedOnly(Boolean(value))} />
                      Только выбранные
                    </label>
                    <Select onValueChange={applyPreset}>
                      <SelectTrigger className="h-10 w-full rounded-lg border-slate-200 bg-white md:w-[220px]">
                        <SelectValue placeholder="Пресет" />
                      </SelectTrigger>
                      <SelectContent>
                        {PRESETS.map((preset) => (
                          <SelectItem key={preset.id} value={preset.id}>
                            {preset.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="max-h-[560px] overflow-auto">
                    {accounts.length && roots.length ? (
                      roots.map((account) => renderAccount(account))
                    ) : accounts.length ? (
                      <div className="p-6 text-sm text-slate-500">
                        Счета загружены, но дерево не удалось построить. Попробуйте обновить план счетов.
                      </div>
                    ) : (
                      <div className="p-6 text-sm text-slate-500">
                        План счетов еще не загружен.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Panel>

            <Panel title="Просмотр данных" icon={<FileText className="h-5 w-5" />}>
              <div className="mb-3 flex flex-wrap gap-2">
                {[
                  ["entries", "Проводки"],
                  ["balances", "Остатки и обороты"],
                  ["errors", "Ошибки"],
                ].map(([value, label]) => (
                  <Button
                    key={value}
                    type="button"
                    size="sm"
                    variant={activeTab === value ? "default" : "outline"}
                    onClick={() => setActiveTab(value as ViewTab)}
                  >
                    {label}
                  </Button>
                ))}
                <Button type="button" size="sm" variant="outline" onClick={reloadDataViews} disabled={dataLoading || !connected}>
                  {dataLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                  Обновить
                </Button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                {activeTab === "entries" ? (
                  <table className="w-full min-w-[1040px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Дата</th>
                        <th className="px-3 py-2">Документ</th>
                        <th className="px-3 py-2">Дт</th>
                        <th className="px-3 py-2">Кт</th>
                        <th className="px-3 py-2 text-right">Сумма</th>
                        <th className="px-3 py-2">Кому платим</th>
                        <th className="px-3 py-2">Описание</th>
                        <th className="px-3 py-2">Статус</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((entry) => (
                        <tr key={entry.id} className="border-t border-slate-100">
                          <td className="px-3 py-2">{formatDate(entry.entry_date)}</td>
                          <td className="px-3 py-2">{entry.document_number ?? "Не указан"}</td>
                          <td className="px-3 py-2 font-mono">{entry.debit_account_code}</td>
                          <td className="px-3 py-2 font-mono">{entry.credit_account_code}</td>
                          <td className="px-3 py-2 text-right font-medium">{formatMoney(entry.amount)}</td>
                          <td className="max-w-[220px] truncate px-3 py-2">{entry.counterparty_name ?? "—"}</td>
                          <td className="max-w-[280px] truncate px-3 py-2">{entry.description}</td>
                          <td className="px-3 py-2">{entry.posting_status ?? "Не указан"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}

                {activeTab === "balances" ? (
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Счет</th>
                        <th className="px-3 py-2">Период</th>
                        <th className="px-3 py-2 text-right">Нач. Дт</th>
                        <th className="px-3 py-2 text-right">Нач. Кт</th>
                        <th className="px-3 py-2 text-right">Оборот Дт</th>
                        <th className="px-3 py-2 text-right">Оборот Кт</th>
                        <th className="px-3 py-2 text-right">Кон. Дт</th>
                        <th className="px-3 py-2 text-right">Кон. Кт</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balances.map((balance) => (
                        <tr key={balance.id} className="border-t border-slate-100">
                          <td className="px-3 py-2 font-mono">{balance.sub_account_code ?? balance.account_code}</td>
                          <td className="px-3 py-2">{balance.period_start?.slice(0, 10)} - {balance.period_end?.slice(0, 10)}</td>
                          <td className="px-3 py-2 text-right">{formatMoney(balance.opening_debit)}</td>
                          <td className="px-3 py-2 text-right">{formatMoney(balance.opening_credit)}</td>
                          <td className="px-3 py-2 text-right">{formatMoney(balance.debit_turnover)}</td>
                          <td className="px-3 py-2 text-right">{formatMoney(balance.credit_turnover)}</td>
                          <td className="px-3 py-2 text-right">{formatMoney(balance.closing_debit)}</td>
                          <td className="px-3 py-2 text-right">{formatMoney(balance.closing_credit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}

                {activeTab === "errors" ? (
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Время</th>
                        <th className="px-3 py-2">Этап</th>
                        <th className="px-3 py-2">Объект</th>
                        <th className="px-3 py-2">Ошибка</th>
                      </tr>
                    </thead>
                    <tbody>
                      {errors.map((error) => (
                        <tr key={error.id} className="border-t border-slate-100">
                          <td className="px-3 py-2">{formatDate(error.createdAt)}</td>
                          <td className="px-3 py-2">{error.stage}</td>
                          <td className="px-3 py-2">{error.externalId ?? "Не указан"}</td>
                          <td className="px-3 py-2">{error.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
              </div>
            </Panel>
          </div>

          <aside className="flex flex-col gap-4 xl:sticky xl:top-4 xl:self-start">
            <Panel title="Синхронизация" icon={<PlayCircle className="h-5 w-5" />}>
              <div className="space-y-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-950">
                        {syncSession?.stage ?? "Не запущена"}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {syncSession?.currentOperation ?? "Нет активной задачи"}
                      </div>
                    </div>
                    <Badge className="rounded-md">{syncSession?.status ?? "Idle"}</Badge>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-blue-600 transition-all"
                      style={{ width: `${syncSession?.percent ?? 0}%` }}
                    />
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-slate-600">
                    <span>Обработано: {syncSession?.processedRecords ?? 0}</span>
                    <span>Обновлено: {syncSession?.updatedRecords ?? 0}</span>
                    <span>Ошибок: {syncSession?.errorCount ?? 0}</span>
                  </div>
                  {syncSession?.lastError ? (
                    <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">
                      {syncSession.lastError}
                    </div>
                  ) : null}
                </div>

                <Button type="button" onClick={startSync} disabled={loading || !connected || !form.organizationExternalId || isRunning(syncSession)} className="w-full">
                  {isRunning(syncSession) ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlayCircle className="mr-2 h-4 w-4" />}
                  Запустить синхронизацию
                </Button>
                <Button type="button" variant="outline" onClick={saveSettings} disabled={loading || !connected || !form.organizationExternalId} className="w-full">
                  <Settings2 className="mr-2 h-4 w-4" />
                  Сохранить настройки
                </Button>
              </div>
            </Panel>

            <Panel title="Настройки данных" icon={<SlidersHorizontal className="h-5 w-5" />}>
              <div className="grid gap-2 text-sm">
                {ONE_C_DATA_TYPE_OPTIONS.map(({ key, label }) => (
                  <label key={key} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <span>{label}</span>
                    <Checkbox
                      checked={dataTypeSettings[key]}
                      onCheckedChange={(value) => {
                        const checked = Boolean(value);
                        setDataTypeSettings((previous) => ({
                          ...previous,
                          [key]: checked,
                        }));
                        setSelection((previous) =>
                          Object.fromEntries(
                            Object.entries(previous).map(([id, item]) => [
                              id,
                              { ...item, [key]: checked },
                            ]),
                          ),
                        );
                      }}
                    />
                  </label>
                ))}
              </div>
            </Panel>

            <Panel title="История" icon={<Database className="h-5 w-5" />}>
              <div className="space-y-2">
                {history.length ? (
                  history.map((item) => (
                    <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{item.stage}</span>
                        <Badge variant="outline" className="rounded-md">
                          {item.status}
                        </Badge>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatDate(item.startedAt)} - {formatDate(item.completedAt)}
                      </div>
                      {item.status === "Failed" ? (
                        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => void retryOneCSync(item.id).then(setSyncSession)}>
                          Повторить
                        </Button>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-500">
                    История синхронизаций пуста.
                  </div>
                )}
              </div>
            </Panel>

            <Panel title="Безопасность" icon={<ShieldCheck className="h-5 w-5" />}>
              <div className="space-y-2 text-sm text-slate-600">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <span>API key</span>
                  <Badge variant="outline">{status?.hasApiKey ? "Сохранен" : "Нет"}</Badge>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <span>Bearer token</span>
                  <Badge variant="outline">{status?.hasBearerToken ? "Сохранен" : "Нет"}</Badge>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <span>Пароль</span>
                  <Badge variant="outline">{status?.hasPassword ? "Сохранен" : "Нет"}</Badge>
                </div>
              </div>
            </Panel>
          </aside>
        </div>
      </div>
    </div>
  );
}
