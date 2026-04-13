"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  DatabaseZap,
  Eye,
  LoaderCircle,
  PencilLine,
  Plus,
  RefreshCcw,
  ScanSearch,
  Sparkles,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectSearch, type Option } from "@/components/ui/select-search";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createAutomationRule,
  deleteAutomationRule,
  fetchAutomationRuleConstructorData,
  fetchAutomationRuleDdsDirectoryTree,
  fetchAutomationRules,
  previewAutomationRule,
  updateAutomationRule,
  type ActionType,
  type AutomationRule,
  type AutomationRuleConstructorDirectory,
  type AutomationRuleDdsTreeItem,
  type AutomationRuleDraftDto,
  type AutomationRulePreviewItem,
  type ConditionField,
  type ConditionOperator,
} from "@/lib/automationRules";
import { fetchContractorsData } from "@/lib/contractors";
import { cn, formatCurrency } from "@/lib/utils";

interface DdsOption {
  id: string;
  name: string;
  group: string;
}

interface ContractorOption {
  id: string;
  name: string;
  inn: string;
  label: string;
}

interface PreviewRow extends AutomationRulePreviewItem {
  contractorName: string;
  currentDdsDirectoryName: string;
  newDdsDirectoryName: string;
  willChange: boolean;
}

type SelectOption<T extends string> = {
  value: T;
  label: string;
};

const UI = {
  heroBadge: "Автоматизация Журнала Операций",
  title: "Правила автоматизации",
  subtitle:
    "Создавайте правила по назначению платежа, контрагенту или сумме и автоматически назначайте статью ДДС.",
  addRule: "Добавить правило",
  activeRules: "Активные правила",
  previewOps: "Операций в предпросмотре",
  willUpdate: "Будет обновлено",
  rules: "Правила",
  rulesList: "Список правил",
  refresh: "Обновить",
  noRules: "Правил пока нет",
  noRulesText:
    "Создайте первое правило, чтобы автоматически назначать статью ДДС для подходящих операций.",
  priorityHint: "Чем меньше приоритет, тем раньше backend применит правило.",
  applyExistingHint:
    "Если включено, backend переприменит правило к уже существующим операциям после сохранения.",
  overwriteHint:
    "Если включить этот параметр, заполненная статья ДДС в журнале операции может быть перезаписана.",
  preview: "Предпросмотр",
  previewTitle: "Какие операции попадут под правило",
  found: "Найдено",
  loadingPreview: "Загружаем предпросмотр...",
  noMatches: "Совпадений пока нет",
  noMatchesText:
    "Измените условие и запустите предпросмотр, чтобы увидеть подходящие операции.",
  paymentDate: "Дата платежа",
  amount: "Сумма",
  paymentPurpose: "Назначение платежа",
  contractor: "Контрагент",
  currentDds: "Текущая статья ДДС",
  newDds: "Новая статья ДДС",
  constructor: "Конструктор",
  edit: "Редактирование",
  newRule: "Новое правило",
  field: "Поле условия",
  operator: "Оператор",
  priority: "Приоритет",
  action: "Действие",
  ddsArticle: "Статья ДДС",
  loadingDds: "Загружаем статьи ДДС...",
  chooseDds: "Выберите статью ДДС",
  ddsFailed: "Статьи ДДС пока недоступны.",
  retry: "Повторить",
  enabled: "Правило активно",
  applyToExisting: "Применить к существующим операциям",
  overwriteFilled: "Перезаписывать заполненную статью ДДС",
  previewButton: "Предпросмотр",
  save: "Сохранить",
  create: "Создать правило",
  delete: "Удалить",
  condition: "Условие",
  actionSummary: "Действие",
  contains: "Содержит",
  notContains: "Не содержит",
  equals: "Равно",
  notEquals: "Не равно",
  assignDds: "Назначить статью ДДС",
  notSelected: "Не выбрано",
  ddsShort: "статья ДДС не выбрана",
  contractorShort: "контрагент не выбран",
  emptyValue: "Значение не заполнено",
  willBeUpdated: "Будет обновлено",
  noChanges: "Без изменений",
  enterCondition: "Заполните обязательные поля, чтобы выполнить предпросмотр.",
  chooseDdsToast: "Выберите статью ДДС.",
  loadConstructorError: "Не удалось загрузить данные конструктора правил.",
  loadDdsErrorText: "Не удалось получить список статей ДДС из справочника.",
  loadRulesError: "Не удалось загрузить список правил.",
  previewError: "Не удалось получить предпросмотр правила.",
  saveError: "Не удалось сохранить правило.",
  deleteError: "Не удалось удалить правило.",
  updated: "Правило обновлено",
  created: "Правило создано",
  updatedOps: "Обновлено операций",
  newOnlyText: "Правило будет применяться только к новым операциям.",
  deleted: "Правило удалено",
  active: "Активно",
  inactive: "Неактивно",
  applyExisting: "С существующими операциями",
  onlyNew: "Только новые операции",
  overwriteAllowed: "Перезапись разрешена",
  overwriteDisabled: "Без перезаписи",
  createdAt: "Создано",
  editRule: "Редактировать",
  deleteRule: "Удалить",
  contractorSelectPlaceholder: "Выберите контрагента",
  contractorSearchPlaceholder: "Поиск по названию или ИНН",
  contractorEmpty: "Контрагенты не найдены.",
  loadingContractors: "Загружаем контрагентов...",
  contractorLoadFailed: "Не удалось загрузить контрагентов.",
  contractorValueOnlyFromList: "Выберите контрагента только из списка.",
  textInputPlaceholder: "Например: налог",
  previewStale:
    "Форма изменилась после последнего предпросмотра. Обновите предпросмотр.",
  notSpecified: "Не указано",
} as const;

const FIELD_LABELS: Record<ConditionField, string> = {
  payment_purpose: "Назначение платежа",
  contractor_id: "Контрагент",
  payment_amount: "Сумма",
};

const OPERATOR_LABELS: Record<ConditionOperator, string> = {
  contains: "Содержит",
  not_contains: "Не содержит",
  equals: "Равно",
  not_equals: "Не равно",
  greater_than: "Больше",
  greater_than_or_equal: "Больше или равно",
  less_than: "Меньше",
  less_than_or_equal: "Меньше или равно",
};

const ACTION_LABELS: Record<ActionType, string> = {
  assign_dds_directory: "Назначить статью ДДС",
};

const FIELD_OPERATOR_MAP: Record<ConditionField, ConditionOperator[]> = {
  payment_purpose: ["contains", "not_contains"],
  contractor_id: ["equals", "not_equals"],
  payment_amount: [
    "equals",
    "not_equals",
    "greater_than",
    "greater_than_or_equal",
    "less_than",
    "less_than_or_equal",
  ],
};

const DEFAULT_FIELD_OPTIONS: Array<SelectOption<ConditionField>> = [
  { value: "payment_purpose", label: FIELD_LABELS.payment_purpose },
  { value: "contractor_id", label: FIELD_LABELS.contractor_id },
  { value: "payment_amount", label: FIELD_LABELS.payment_amount },
];

const DEFAULT_OPERATOR_OPTIONS: Array<SelectOption<ConditionOperator>> = [
  { value: "contains", label: OPERATOR_LABELS.contains },
  { value: "not_contains", label: OPERATOR_LABELS.not_contains },
  { value: "equals", label: OPERATOR_LABELS.equals },
  { value: "not_equals", label: OPERATOR_LABELS.not_equals },
  { value: "greater_than", label: OPERATOR_LABELS.greater_than },
  {
    value: "greater_than_or_equal",
    label: OPERATOR_LABELS.greater_than_or_equal,
  },
  { value: "less_than", label: OPERATOR_LABELS.less_than },
  {
    value: "less_than_or_equal",
    label: OPERATOR_LABELS.less_than_or_equal,
  },
];

const DEFAULT_ACTION_OPTIONS: Array<SelectOption<ActionType>> = [
  {
    value: "assign_dds_directory",
    label: ACTION_LABELS.assign_dds_directory,
  },
];

const sortRules = (a: AutomationRule, b: AutomationRule) =>
  a.priority - b.priority ||
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

const getNextPriority = (rules: AutomationRule[]) => {
  if (!rules.length) return 10;
  return Math.max(...rules.map((rule) => rule.priority)) + 10;
};

const getDefaultOperatorForField = (field: ConditionField) =>
  FIELD_OPERATOR_MAP[field][0];

const createEmptyDraft = (
  priority: number,
  ddsOptions: DdsOption[],
): AutomationRuleDraftDto => ({
  conditionField: "payment_purpose",
  conditionOperator: getDefaultOperatorForField("payment_purpose"),
  conditionValue: "",
  actionType: "assign_dds_directory",
  actionValue: ddsOptions[0]?.id ?? "",
  priority,
  isEnabled: true,
  applyToExisting: true,
  overwriteExistingValue: false,
});

const mapRuleToDraft = (rule: AutomationRule): AutomationRuleDraftDto => ({
  conditionField: rule.conditionField,
  conditionOperator: rule.conditionOperator,
  conditionValue: rule.conditionValue,
  actionType: rule.actionType,
  actionValue: rule.actionValue,
  priority: rule.priority,
  isEnabled: rule.isEnabled,
  applyToExisting: rule.applyToExisting,
  overwriteExistingValue: rule.overwriteExistingValue,
});

const normalizeDraft = (
  draft: AutomationRuleDraftDto,
): AutomationRuleDraftDto => ({
  ...draft,
  conditionOperator: FIELD_OPERATOR_MAP[draft.conditionField].includes(
    draft.conditionOperator,
  )
    ? draft.conditionOperator
    : getDefaultOperatorForField(draft.conditionField),
  conditionValue:
    draft.conditionField === "payment_purpose"
      ? draft.conditionValue.trim()
      : draft.conditionField === "payment_amount"
        ? normalizePaymentAmountValue(draft.conditionValue)
        : draft.conditionValue,
  priority:
    Number.isFinite(draft.priority) && draft.priority >= 0 ? draft.priority : 0,
});

const normalizeApiOptions = <T extends string>(
  items: Array<{ value: T; label?: string }> | string[] | undefined,
  labelMap: Record<T, string>,
): Array<SelectOption<T>> => {
  const options = new Map<T, string>(
    (Object.entries(labelMap) as Array<[T, string]>).map(([value, label]) => [
      value,
      label,
    ]),
  );

  items?.forEach((item) => {
    if (typeof item === "string") {
      if (item in labelMap) {
        options.set(item as T, labelMap[item as T]);
      }
      return;
    }

    if (item.value in labelMap) {
      options.set(item.value, item.label?.trim() || labelMap[item.value]);
    }
  });

  return Array.from(options.entries()).map(([value, label]) => ({
    value,
    label,
  }));
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return fallback;
};

const formatRuleDate = (value: string) =>
  new Date(value).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

const formatPreviewDate = (value: string) =>
  new Date(value).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const normalizePaymentAmountValue = (value: string) => {
  const normalized = value.replace(/\s+/g, "").replace(/,/g, ".").trim();

  if (normalized.startsWith("-.")) {
    return `-0${normalized.slice(1)}`;
  }

  if (normalized.startsWith(".")) {
    return `0${normalized}`;
  }

  if (normalized.endsWith(".")) {
    return normalized.slice(0, -1);
  }

  return normalized;
};

const isValidPaymentAmountValue = (value: string) => {
  const normalized = normalizePaymentAmountValue(value);

  if (!normalized) {
    return false;
  }

  return /^-?(?:\d+|\d+\.\d+|\.\d+)$/.test(normalized);
};

const formatPaymentAmountConditionValue = (value: string) => {
  const normalized = normalizePaymentAmountValue(value);

  if (!normalized) {
    return UI.emptyValue;
  }

  const numericValue = Number(normalized);

  if (!Number.isFinite(numericValue)) {
    return normalized;
  }

  return numericValue.toLocaleString("ru-RU", {
    maximumFractionDigits: 20,
  });
};

const flattenDdsTree = (
  items: AutomationRuleDdsTreeItem[],
  path: string[] = [],
): DdsOption[] =>
  items.flatMap((item) => {
    const nextPath = item.isGroup ? [...path, item.name] : path;
    const currentItem =
      !item.isDeleted && !item.isGroup
        ? [{ id: item.id, name: item.name, group: path.join(" / ") }]
        : [];
    const children = item.children?.length
      ? flattenDdsTree(item.children, nextPath)
      : [];
    return [...currentItem, ...children];
  });

const normalizeDdsTreeOptions = (items: AutomationRuleDdsTreeItem[]) => {
  const uniqueOptions = new Map<string, DdsOption>();

  flattenDdsTree(items).forEach((item) => {
    if (!uniqueOptions.has(item.id)) {
      uniqueOptions.set(item.id, item);
    }
  });

  return Array.from(uniqueOptions.values()).sort((left, right) =>
    left.name.localeCompare(right.name, "ru"),
  );
};

const normalizeConstructorDdsOptions = (
  items: AutomationRuleConstructorDirectory[] = [],
) => {
  const uniqueOptions = new Map<string, DdsOption>();

  items.forEach((item) => {
    if (!item.id || !item.name || uniqueOptions.has(item.id)) {
      return;
    }

    uniqueOptions.set(item.id, {
      id: item.id,
      name: item.name,
      group: item.group ?? "",
    });
  });

  return Array.from(uniqueOptions.values()).sort((left, right) =>
    left.name.localeCompare(right.name, "ru"),
  );
};

const sanitizeVisibleText = (value: string) =>
  value.replace(/пїЅ/gi, " ").replace(/�/gu, " ").replace(/\s+/g, " ").trim();

const sanitizeInn = (value: string | null | undefined) =>
  (value ?? "").replace(/[^\d]/g, "").trim();

const normalizeContractorOptions = (
  items: Array<{
    id: string;
    name: string;
    inn?: string | null;
  }>,
) => {
  const uniqueOptions = new Map<string, ContractorOption>();

  items.forEach((item) => {
    if (!item.id || !item.name || uniqueOptions.has(item.id)) {
      return;
    }

    const name = sanitizeVisibleText(item.name);
    const inn = sanitizeInn(item.inn);

    if (!name) {
      return;
    }

    uniqueOptions.set(item.id, {
      id: item.id,
      name,
      inn,
      label: inn ? `${name} (${inn})` : name,
    });
  });

  return Array.from(uniqueOptions.values()).sort((left, right) =>
    left.name.localeCompare(right.name, "ru"),
  );
};
const mergeVisibleRules = (
  activeRules: AutomationRule[],
  shadowRules: AutomationRule[],
) => {
  const activeRuleIds = new Set(activeRules.map((rule) => rule.id));

  return [
    ...activeRules,
    ...shadowRules.filter((rule) => !activeRuleIds.has(rule.id)),
  ]
    .filter((rule) => !rule.isDeleted)
    .sort(sortRules);
};

const upsertShadowRule = (
  shadowRules: AutomationRule[],
  nextRule: AutomationRule,
) =>
  [...shadowRules.filter((rule) => rule.id !== nextRule.id), nextRule]
    .filter((rule) => !rule.isDeleted && !rule.isEnabled)
    .sort(sortRules);

function MetricCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone: "blue" | "emerald" | "amber";
}) {
  const toneClassName = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
  }[tone];

  return (
    <Card className="rounded-[28px] border border-white/70 bg-white/90 p-5 shadow-[0_20px_60px_-42px_rgba(15,23,42,0.45)] backdrop-blur">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
            {label}
          </p>
          <p className="text-2xl font-black tracking-tight text-slate-950">
            {value}
          </p>
        </div>
        <div className={cn("rounded-2xl p-3 ring-1", toneClassName)}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}

function FlagOption({
  checked,
  label,
  onCheckedChange,
}: {
  checked: boolean;
  label: string;
  onCheckedChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-[20px] border border-slate-200 bg-slate-50/80 px-4 py-3 transition hover:border-slate-300 hover:bg-white">
      <Checkbox
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
      />
      <span className="text-sm font-medium text-slate-800">{label}</span>
    </label>
  );
}

function RulesSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="rounded-[28px] border border-white bg-white/90 p-5 shadow-sm"
        >
          <div className="mb-4 h-5 w-44 animate-pulse rounded-full bg-slate-100" />
          <div className="h-5 w-4/5 animate-pulse rounded bg-slate-100" />
          <div className="mt-3 h-5 w-3/5 animate-pulse rounded bg-slate-100" />
          <div className="mt-5 h-4 w-48 animate-pulse rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export default function AutomationRulesScreen() {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [ddsOptions, setDdsOptions] = useState<DdsOption[]>([]);
  const [contractorOptions, setContractorOptions] = useState<
    ContractorOption[]
  >([]);
  const [fieldOptions, setFieldOptions] = useState<
    Array<SelectOption<ConditionField>>
  >(DEFAULT_FIELD_OPTIONS);
  const [operatorOptions, setOperatorOptions] = useState<
    Array<SelectOption<ConditionOperator>>
  >(DEFAULT_OPERATOR_OPTIONS);
  const [actionOptions, setActionOptions] = useState<
    Array<SelectOption<ActionType>>
  >(DEFAULT_ACTION_OPTIONS);
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AutomationRuleDraftDto>(
    createEmptyDraft(10, []),
  );
  const [previewItems, setPreviewItems] = useState<AutomationRulePreviewItem[]>(
    [],
  );
  const [previewTotal, setPreviewTotal] = useState(0);
  const [isRulesLoading, setIsRulesLoading] = useState(true);
  const [isConstructorLoading, setIsConstructorLoading] = useState(true);
  const [isDdsLoading, setIsDdsLoading] = useState(true);
  const [isContractorsLoading, setIsContractorsLoading] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingRuleId, setDeletingRuleId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [contractorError, setContractorError] = useState<string | null>(null);
  const [lastPreviewSignature, setLastPreviewSignature] = useState<
    string | null
  >(null);

  const contractorsRequestRef = useRef<Promise<
    ContractorOption[] | null
  > | null>(null);
  const contractorOptionsRef = useRef<ContractorOption[]>([]);
  const ddsOptionsRef = useRef<DdsOption[]>([]);
  const rulesRef = useRef<AutomationRule[]>([]);
  const shadowRulesRef = useRef<AutomationRule[]>([]);
  const selectedRuleIdRef = useRef<string | null>(null);

  const ensureContractorsLoaded = useCallback(async (force = false) => {
    if (!force && contractorOptionsRef.current.length) {
      return contractorOptionsRef.current;
    }

    if (contractorsRequestRef.current) {
      return contractorsRequestRef.current;
    }

    setIsContractorsLoading(true);
    setContractorError(null);

    const request = fetchContractorsData()
      .then((response) => {
        if (!response) {
          const message = UI.contractorLoadFailed;
          setContractorError(message);
          return null;
        }

        const nextOptions = normalizeContractorOptions(response);
        contractorOptionsRef.current = nextOptions;
        setContractorOptions(nextOptions);
        setContractorError(null);
        return nextOptions;
      })
      .finally(() => {
        contractorsRequestRef.current = null;
        setIsContractorsLoading(false);
      });

    contractorsRequestRef.current = request;
    return request;
  }, []);

  useEffect(() => {
    contractorOptionsRef.current = contractorOptions;
  }, [contractorOptions]);

  useEffect(() => {
    ddsOptionsRef.current = ddsOptions;
  }, [ddsOptions]);

  const selectedRule = rules.find((rule) => rule.id === selectedRuleId) ?? null;
  const selectedDdsOption =
    ddsOptions.find((option) => option.id === draft.actionValue) ?? null;
  const contractorOptionsForSelect: Option[] = useMemo(
    () =>
      contractorOptions.map((contractor) => ({
        value: contractor.id,
        label: contractor.label,
      })),
    [contractorOptions],
  );
  const contractorIds = useMemo(
    () => new Set(contractorOptions.map((contractor) => contractor.id)),
    [contractorOptions],
  );
  const allowedOperators = useMemo(
    () =>
      operatorOptions.filter((option) =>
        FIELD_OPERATOR_MAP[draft.conditionField].includes(option.value),
      ),
    [draft.conditionField, operatorOptions],
  );
  const previewSignature = useMemo(
    () => JSON.stringify(normalizeDraft(draft)),
    [draft],
  );

  const getDdsName = useCallback(
    (id: string | null | undefined) => {
      if (!id) return UI.notSelected;
      return ddsOptions.find((option) => option.id === id)?.name ?? UI.ddsShort;
    },
    [ddsOptions],
  );

  const getContractorName = useCallback(
    (id: string | null | undefined) => {
      if (!id) return UI.notSpecified;
      return (
        contractorOptions.find((contractor) => contractor.id === id)?.name ??
        UI.contractorShort
      );
    },
    [contractorOptions],
  );

  const getConditionValueLabel = useCallback(
    (currentDraft: AutomationRuleDraftDto) => {
      if (currentDraft.conditionField === "contractor_id") {
        return getContractorName(currentDraft.conditionValue);
      }

      if (currentDraft.conditionField === "payment_amount") {
        return formatPaymentAmountConditionValue(currentDraft.conditionValue);
      }

      return currentDraft.conditionValue.trim() || UI.emptyValue;
    },
    [getContractorName],
  );

  const formatConditionText = useCallback(
    (currentDraft: AutomationRuleDraftDto) => {
      const valueLabel = getConditionValueLabel(currentDraft);
      const displayValue =
        currentDraft.conditionField === "payment_amount"
          ? valueLabel
          : `"${valueLabel}"`;

      return `${FIELD_LABELS[currentDraft.conditionField]} ${OPERATOR_LABELS[
        currentDraft.conditionOperator
      ].toLowerCase()} ${displayValue}`;
    },
    [getConditionValueLabel],
  );

  const formatActionText = useCallback(
    (currentDraft: AutomationRuleDraftDto) =>
      `${ACTION_LABELS[currentDraft.actionType]} "${getDdsName(
        currentDraft.actionValue,
      )}"`,
    [getDdsName],
  );

  const buildRuleSentence = useCallback(
    (currentDraft: AutomationRuleDraftDto) =>
      `Если ${formatConditionText(currentDraft).toLowerCase()}, ${formatActionText(
        currentDraft,
      ).toLowerCase()}.`,
    [formatActionText, formatConditionText],
  );

  const previewRows: PreviewRow[] = useMemo(
    () =>
      previewItems.map((item) => {
        const contractorId = item.contractorId ?? item.contractorsId ?? null;
        return {
          ...item,
          contractorName: getContractorName(contractorId),
          currentDdsDirectoryName: getDdsName(item.currentDdsDirectoryId),
          newDdsDirectoryName: getDdsName(item.newDdsDirectoryId),
          willChange: item.currentDdsDirectoryId !== item.newDdsDirectoryId,
        };
      }),
    [getContractorName, getDdsName, previewItems],
  );

  const previewChangedCount = previewRows.filter(
    (item) => item.willChange,
  ).length;

  const validateDraft = useCallback(
    async (currentDraft: AutomationRuleDraftDto) => {
      const payload = normalizeDraft(currentDraft);

      if (!payload.conditionField || !payload.conditionOperator) {
        return UI.enterCondition;
      }

      if (payload.priority < 0) {
        return "Приоритет не может быть меньше нуля.";
      }

      if (!payload.actionType) {
        return UI.enterCondition;
      }

      if (!payload.actionValue) {
        return UI.chooseDdsToast;
      }

      const availableDdsOptions = ddsOptionsRef.current.length
        ? ddsOptionsRef.current
        : ddsOptions;

      if (
        !availableDdsOptions.some((item) => item.id === payload.actionValue)
      ) {
        return "Выберите статью DDS из справочника.";
      }

      if (payload.conditionField === "payment_purpose") {
        if (!payload.conditionValue.trim()) {
          return "Укажите значение для назначения платежа.";
        }
        return null;
      }

      if (payload.conditionField === "payment_amount") {
        if (!payload.conditionValue) {
          return "Укажите сумму операции.";
        }

        if (!isValidPaymentAmountValue(payload.conditionValue)) {
          return "Введите корректную сумму операции.";
        }

        return null;
      }

      const resolvedContractors = contractorOptions.length
        ? contractorOptions
        : ((await ensureContractorsLoaded()) ?? []);
      const resolvedContractorIds = new Set(
        resolvedContractors.map((contractor) => contractor.id),
      );

      if (!resolvedContractors.length) {
        return contractorError ?? UI.loadingContractors;
      }

      if (!payload.conditionValue) {
        return "Выберите контрагента из списка.";
      }

      if (!resolvedContractorIds.has(payload.conditionValue)) {
        return UI.contractorValueOnlyFromList;
      }

      return null;
    },
    [contractorError, contractorOptions, ddsOptions, ensureContractorsLoaded],
  );

  const openCreateMode = useCallback(
    (rulesSnapshot: AutomationRule[] = rulesRef.current) => {
      selectedRuleIdRef.current = null;
      setSelectedRuleId(null);
      setPreviewItems([]);
      setPreviewTotal(0);
      setPreviewError(null);
      setLastPreviewSignature(null);
      setDraft(
        createEmptyDraft(getNextPriority(rulesSnapshot), ddsOptionsRef.current),
      );
    },
    [],
  );

  const selectRule = useCallback((rule: AutomationRule) => {
    selectedRuleIdRef.current = rule.id;
    setSelectedRuleId(rule.id);
    setPreviewItems([]);
    setPreviewTotal(0);
    setPreviewError(null);
    setLastPreviewSignature(null);
    setDraft(mapRuleToDraft(rule));
  }, []);

  const loadConstructorData = useCallback(async () => {
    setIsConstructorLoading(true);
    setIsDdsLoading(true);

    try {
      const constructorData = await fetchAutomationRuleConstructorData();
      setFieldOptions(
        normalizeApiOptions(constructorData.fields, FIELD_LABELS),
      );
      setOperatorOptions(
        normalizeApiOptions(constructorData.operators, OPERATOR_LABELS),
      );
      setActionOptions(
        normalizeApiOptions(constructorData.actions, ACTION_LABELS),
      );

      const constructorContractorOptions = normalizeContractorOptions(
        constructorData.contractors,
      );
      if (
        constructorContractorOptions.length &&
        !contractorOptionsRef.current.length
      ) {
        contractorOptionsRef.current = constructorContractorOptions;
        setContractorOptions(constructorContractorOptions);
      }

      const constructorDdsOptions = normalizeConstructorDdsOptions(
        constructorData.ddsDirectories,
      );
      const nextDdsOptions = constructorDdsOptions.length
        ? constructorDdsOptions
        : normalizeDdsTreeOptions(await fetchAutomationRuleDdsDirectoryTree());

      ddsOptionsRef.current = nextDdsOptions;
      setDdsOptions(nextDdsOptions);
      setDraft((current) => {
        const normalized = normalizeDraft(current);
        const actionValue =
          normalized.actionValue &&
          nextDdsOptions.some((item) => item.id === normalized.actionValue)
            ? normalized.actionValue
            : (nextDdsOptions[0]?.id ?? "");

        return {
          ...normalized,
          actionValue,
        };
      });
    } catch (error) {
      toast.error(getErrorMessage(error, UI.loadConstructorError));
      setFieldOptions(DEFAULT_FIELD_OPTIONS);
      setOperatorOptions(DEFAULT_OPERATOR_OPTIONS);
      setActionOptions(DEFAULT_ACTION_OPTIONS);

      try {
        const tree = await fetchAutomationRuleDdsDirectoryTree();
        const nextDdsOptions = normalizeDdsTreeOptions(tree);
        ddsOptionsRef.current = nextDdsOptions;
        setDdsOptions(nextDdsOptions);
        setDraft((current) => ({
          ...normalizeDraft(current),
          actionValue: current.actionValue || nextDdsOptions[0]?.id || "",
        }));
      } catch (ddsError) {
        toast.error(getErrorMessage(ddsError, UI.loadDdsErrorText));
        ddsOptionsRef.current = [];
        setDdsOptions([]);
      }
    } finally {
      setIsConstructorLoading(false);
      setIsDdsLoading(false);
    }
  }, []);

  const loadRules = useCallback(
    async (
      nextSelectedId?: string | null,
      shadowSnapshot: AutomationRule[] = shadowRulesRef.current,
    ) => {
      setIsRulesLoading(true);

      try {
        const nextActiveRules = (await fetchAutomationRules()).sort(sortRules);
        const mergedRules = mergeVisibleRules(nextActiveRules, shadowSnapshot);

        rulesRef.current = mergedRules;
        setRules(mergedRules);

        if (
          mergedRules.some((rule) => rule.conditionField === "contractor_id")
        ) {
          void ensureContractorsLoaded();
        }

        const targetSelectedId =
          typeof nextSelectedId === "undefined"
            ? selectedRuleIdRef.current
            : nextSelectedId;

        if (targetSelectedId) {
          const matchedRule = mergedRules.find(
            (rule) => rule.id === targetSelectedId,
          );
          if (matchedRule) {
            selectRule(matchedRule);
          } else {
            openCreateMode(mergedRules);
          }
          return;
        }

        openCreateMode(mergedRules);
      } catch (error) {
        toast.error(getErrorMessage(error, UI.loadRulesError));
        const fallbackRules = mergeVisibleRules([], shadowSnapshot);
        rulesRef.current = fallbackRules;
        setRules(fallbackRules);
        openCreateMode(fallbackRules);
      } finally {
        setIsRulesLoading(false);
      }
    },
    [ensureContractorsLoaded, openCreateMode, selectRule],
  );

  useEffect(() => {
    void Promise.all([loadConstructorData(), loadRules(null)]);
  }, [loadConstructorData, loadRules]);

  useEffect(() => {
    if (draft.conditionField === "contractor_id") {
      void ensureContractorsLoaded();
    }
  }, [draft.conditionField, ensureContractorsLoaded]);

  useEffect(() => {
    if (selectedRule?.conditionField === "contractor_id") {
      void ensureContractorsLoaded();
    }
  }, [ensureContractorsLoaded, selectedRule]);

  useEffect(() => {
    setDraft((current) => {
      const allowed = FIELD_OPERATOR_MAP[current.conditionField];
      if (allowed.includes(current.conditionOperator)) {
        return current;
      }

      return {
        ...current,
        conditionOperator: allowed[0],
      };
    });
  }, [draft.conditionField]);

  useEffect(() => {
    if (!ddsOptions.length) {
      return;
    }

    if (
      draft.actionValue &&
      ddsOptions.some((item) => item.id === draft.actionValue)
    ) {
      return;
    }

    setDraft((current) => ({ ...current, actionValue: ddsOptions[0].id }));
  }, [ddsOptions, draft.actionValue]);

  useEffect(() => {
    if (lastPreviewSignature && lastPreviewSignature !== previewSignature) {
      setPreviewError(null);
    }
  }, [lastPreviewSignature, previewSignature]);

  const previewDisabledReason = useMemo(() => {
    const payload = normalizeDraft(draft);

    if (!payload.conditionField || !payload.conditionOperator) {
      return UI.enterCondition;
    }

    if (!payload.actionValue) {
      return UI.chooseDdsToast;
    }

    if (
      ddsOptions.length &&
      !ddsOptions.some((item) => item.id === payload.actionValue)
    ) {
      return "Выберите статью DDS из справочника.";
    }

    if (payload.conditionField === "payment_purpose") {
      return payload.conditionValue.trim()
        ? null
        : "Укажите значение для назначения платежа.";
    }

    if (payload.conditionField === "payment_amount") {
      if (!payload.conditionValue) {
        return "Укажите сумму операции.";
      }

      return isValidPaymentAmountValue(payload.conditionValue)
        ? null
        : "Введите корректную сумму операции.";
    }

    if (!payload.conditionValue) {
      return "Выберите контрагента из списка.";
    }

    if (isContractorsLoading) {
      return UI.loadingContractors;
    }

    if (!contractorOptions.length) {
      return contractorError ?? UI.loadingContractors;
    }

    if (!contractorIds.has(payload.conditionValue)) {
      return UI.contractorValueOnlyFromList;
    }

    return null;
  }, [
    contractorError,
    contractorIds,
    contractorOptions.length,
    ddsOptions,
    draft,
    isContractorsLoading,
  ]);

  const handlePreview = async () => {
    const validationMessage = await validateDraft(draft);
    if (validationMessage) {
      toast.error(validationMessage);
      return;
    }

    setIsPreviewLoading(true);
    setPreviewError(null);

    try {
      const payload = normalizeDraft(draft);
      const response = await previewAutomationRule(payload);
      setPreviewItems(response.items ?? []);
      setPreviewTotal(response.total ?? response.items?.length ?? 0);
      setLastPreviewSignature(JSON.stringify(payload));
    } catch (error) {
      const message = getErrorMessage(error, UI.previewError);
      setPreviewItems([]);
      setPreviewTotal(0);
      setPreviewError(message);
      toast.error(message);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleSave = async () => {
    const validationMessage = await validateDraft(draft);
    if (validationMessage) {
      toast.error(validationMessage);
      return;
    }

    setIsSaving(true);

    try {
      const payload = normalizeDraft(draft);
      const response = selectedRule
        ? await updateAutomationRule(selectedRule.id, payload)
        : await createAutomationRule(payload);

      const persistedRule: AutomationRule = {
        id: response.id,
        companyId:
          selectedRule?.companyId ?? rulesRef.current[0]?.companyId ?? "",
        conditionField: payload.conditionField,
        conditionOperator: payload.conditionOperator,
        conditionValue: payload.conditionValue,
        actionType: payload.actionType,
        actionValue: payload.actionValue,
        priority: payload.priority,
        isEnabled: payload.isEnabled,
        applyToExisting: payload.applyToExisting,
        overwriteExistingValue: payload.overwriteExistingValue,
        isDeleted: false,
        createdAt: selectedRule?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const nextShadowRules = payload.isEnabled
        ? shadowRulesRef.current.filter((rule) => rule.id !== response.id)
        : upsertShadowRule(shadowRulesRef.current, persistedRule);

      shadowRulesRef.current = nextShadowRules;
      await loadRules(response.id, nextShadowRules);

      toast.success(selectedRule ? UI.updated : UI.created, {
        description: response.appliedToExisting
          ? `${UI.updatedOps}: ${response.updatedExistingCount}.`
          : UI.newOnlyText,
      });
    } catch (error) {
      toast.error(getErrorMessage(error, UI.saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (ruleId: string) => {
    setDeletingRuleId(ruleId);

    try {
      await deleteAutomationRule(ruleId);
      const nextShadowRules = shadowRulesRef.current.filter(
        (rule) => rule.id !== ruleId,
      );
      shadowRulesRef.current = nextShadowRules;
      await loadRules(
        selectedRuleId === ruleId ? null : selectedRuleId,
        nextShadowRules,
      );
      toast.success(UI.deleted);
    } catch (error) {
      toast.error(getErrorMessage(error, UI.deleteError));
    } finally {
      setDeletingRuleId(null);
    }
  };

  const handleRefresh = async () => {
    const shouldRefreshContractors =
      draft.conditionField === "contractor_id" ||
      rules.some((rule) => rule.conditionField === "contractor_id");

    await Promise.all([
      loadConstructorData(),
      loadRules(selectedRuleId ?? undefined),
      shouldRefreshContractors
        ? ensureContractorsLoaded(true)
        : Promise.resolve(null),
    ]);
  };

  return (
    <div className="space-y-6 pb-12 pt-6">
      <section className="duration-500 animate-in fade-in slide-in-from-bottom-4">
        <Card className="overflow-hidden rounded-[32px] border border-slate-200/70 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.35)]">
          <div className="app-hero-surface relative overflow-hidden px-6 py-7 md:px-8 md:py-8">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -left-16 top-0 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
              <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-cyan-300/10 blur-3xl" />
              <div className="absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-blue-400/10 blur-3xl" />
            </div>

            <div className="relative flex flex-col gap-6 2xl:flex-row 2xl:items-end 2xl:justify-between">
              <div className="max-w-3xl">
                <Badge className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-slate-900/10 px-3 py-1.5 text-xs font-medium text-white/95 backdrop-blur">
                  {UI.heroBadge}
                </Badge>
                <h1 className="text-2xl font-semibold tracking-tight text-white md:text-4xl">
                  {UI.title}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100/90 md:text-base">
                  {UI.subtitle}
                </p>
              </div>

              <Button
                onClick={() => openCreateMode()}
                className="h-12 rounded-2xl border border-white/20 bg-white px-5 font-semibold text-slate-950 shadow-[0_18px_40px_-24px_rgba(8,18,38,0.65)] hover:bg-blue-50"
              >
                <Plus className="mr-2 h-4 w-4" />
                {UI.addRule}
              </Button>
            </div>
          </div>
        </Card>
      </section>

      <div className="grid gap-4 duration-700 animate-in fade-in slide-in-from-bottom-4 md:grid-cols-3">
        <MetricCard
          icon={DatabaseZap}
          label={UI.activeRules}
          value={isRulesLoading ? "..." : String(rules.length)}
          tone="blue"
        />
        <MetricCard
          icon={ScanSearch}
          label={UI.previewOps}
          value={isPreviewLoading ? "..." : String(previewTotal)}
          tone="amber"
        />
        <MetricCard
          icon={CheckCircle2}
          label={UI.willUpdate}
          value={isPreviewLoading ? "..." : String(previewChangedCount)}
          tone="emerald"
        />
      </div>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.5fr)_460px]">
        <div className="space-y-6 duration-700 animate-in fade-in slide-in-from-bottom-4">
          <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
            <div className="border-b border-slate-200 bg-slate-50/90 px-6 py-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                    {UI.rules}
                  </p>
                  <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
                    {UI.rulesList}
                  </h2>
                </div>

                <Button
                  variant="outline"
                  onClick={() => void handleRefresh()}
                  className="h-11 rounded-2xl border-slate-200 px-4"
                >
                  <RefreshCcw className="mr-2 h-4 w-4" />
                  {UI.refresh}
                </Button>
              </div>
            </div>

            <div className="space-y-4 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(241,245,249,0.66))] p-4 sm:p-6">
              {isRulesLoading ? (
                <RulesSkeleton />
              ) : rules.length ? (
                rules.map((rule) => {
                  const isSelected = selectedRuleId === rule.id;
                  const ruleDraft = mapRuleToDraft(rule);
                  return (
                    <div
                      key={rule.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => selectRule(rule)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          selectRule(rule);
                        }
                      }}
                      className={cn(
                        "group w-full rounded-[28px] border p-5 text-left transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-200 focus-visible:ring-offset-2",
                        isSelected
                          ? "border-blue-200 bg-white shadow-[0_22px_55px_-35px_rgba(59,130,246,0.52)] ring-1 ring-blue-100"
                          : "bg-white/92 border-white shadow-sm hover:-translate-y-0.5 hover:shadow-[0_20px_48px_-32px_rgba(15,23,42,0.34)]",
                      )}
                    >
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge className="rounded-full border-0 bg-slate-900 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white">
                            Приоритет {rule.priority}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="rounded-full border-slate-200 bg-slate-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-slate-600"
                          >
                            {rule.isEnabled ? UI.active : UI.inactive}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="rounded-full border-slate-200 bg-slate-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-slate-600"
                          >
                            {rule.applyToExisting
                              ? UI.applyExisting
                              : UI.onlyNew}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="rounded-full border-slate-200 bg-slate-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-slate-600"
                          >
                            {rule.overwriteExistingValue
                              ? UI.overwriteAllowed
                              : UI.overwriteDisabled}
                          </Badge>
                        </div>

                        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
                          <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
                              {UI.condition}
                            </p>
                            <p className="text-[15px] leading-7 text-slate-700">
                              {formatConditionText(ruleDraft)}
                            </p>
                          </div>

                          <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
                              {UI.actionSummary}
                            </p>
                            <p className="text-[15px] leading-7 text-slate-700">
                              {formatActionText(ruleDraft)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col gap-3 pt-1 md:flex-row md:items-center md:justify-between">
                          <span className="text-xs text-slate-500">
                            {UI.createdAt}: {formatRuleDate(rule.createdAt)}
                          </span>

                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={(event) => {
                                event.stopPropagation();
                                selectRule(rule);
                              }}
                              className="h-10 rounded-2xl border-slate-200 px-4"
                            >
                              <PencilLine className="mr-2 h-4 w-4" />
                              {UI.editRule}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={(event) => {
                                event.stopPropagation();
                                void handleDelete(rule.id);
                              }}
                              disabled={deletingRuleId === rule.id}
                              className="h-10 rounded-2xl border-rose-200 px-4 text-rose-700 hover:bg-rose-50 hover:text-rose-700"
                            >
                              {deletingRuleId === rule.id ? (
                                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="mr-2 h-4 w-4" />
                              )}
                              {UI.deleteRule}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-[28px] border border-dashed border-slate-300 bg-white p-10 text-center">
                  <p className="text-lg font-semibold text-slate-900">
                    {UI.noRules}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    {UI.noRulesText}
                  </p>
                </div>
              )}
            </div>
          </Card>

          <Card className="rounded-[32px] border border-slate-200 bg-white/95 p-6 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                  {UI.preview}
                </p>
                <h3 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
                  {UI.previewTitle}
                </h3>
              </div>
              <div className="rounded-[22px] border border-slate-200 bg-slate-50 px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                  {UI.found}
                </p>
                <p className="mt-1 text-3xl font-black tracking-tight text-slate-950">
                  {isPreviewLoading ? "..." : previewTotal}
                </p>
              </div>
            </div>

            {lastPreviewSignature &&
            lastPreviewSignature !== previewSignature ? (
              <div className="mt-6 rounded-[22px] border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
                {UI.previewStale}
              </div>
            ) : null}

            {previewError ? (
              <div className="mt-6 rounded-[22px] border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
                {previewError}
              </div>
            ) : null}

            <div className="mt-6 overflow-hidden rounded-[26px] border border-slate-200">
              <div className="hidden grid-cols-[130px_150px_minmax(220px,1fr)_220px_210px_210px] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 xl:grid">
                <div>{UI.paymentDate}</div>
                <div>{UI.amount}</div>
                <div>{UI.paymentPurpose}</div>
                <div>{UI.contractor}</div>
                <div>{UI.currentDds}</div>
                <div>{UI.newDds}</div>
              </div>

              <div className="max-h-[460px] overflow-y-auto">
                {isPreviewLoading ? (
                  <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-500">
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                    {UI.loadingPreview}
                  </div>
                ) : previewRows.length ? (
                  previewRows.map((item) => (
                    <div
                      key={item.id}
                      className="grid gap-4 border-b border-slate-100 px-5 py-4 last:border-b-0 xl:grid-cols-[130px_150px_minmax(220px,1fr)_220px_210px_210px]"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 xl:hidden">
                          {UI.paymentDate}
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {formatPreviewDate(item.paymentDate)}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 xl:hidden">
                          {UI.amount}
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {formatCurrency(item.paymentAmount)}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 xl:hidden">
                          {UI.paymentPurpose}
                        </p>
                        <p className="text-sm leading-6 text-slate-700">
                          {item.whatPayingFor || UI.notSpecified}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 xl:hidden">
                          {UI.contractor}
                        </p>
                        <div className="flex items-start gap-2">
                          <Building2 className="mt-0.5 h-4 w-4 text-slate-300" />
                          <p className="text-sm font-medium text-slate-700">
                            {item.contractorName}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 xl:hidden">
                          {UI.currentDds}
                        </p>
                        <p className="text-sm font-medium text-slate-700">
                          {item.currentDdsDirectoryName}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 xl:hidden">
                          {UI.newDds}
                        </p>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {item.newDdsDirectoryName}
                          </p>
                          <ArrowRight className="h-4 w-4 text-slate-300" />
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            "w-fit rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.22em]",
                            item.willChange
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-700",
                          )}
                        >
                          {item.willChange ? UI.willBeUpdated : UI.noChanges}
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-10 text-center">
                    <p className="text-lg font-semibold text-slate-900">
                      {UI.noMatches}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      {UI.noMatchesText}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>

        <aside className="duration-700 animate-in fade-in slide-in-from-right-4">
          <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.4)] backdrop-blur 2xl:sticky 2xl:top-6">
            <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.1),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.96))] px-6 py-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                    {UI.constructor}
                  </p>
                  <h3 className="mt-2 text-[28px] font-black tracking-tight text-slate-950">
                    {selectedRule ? UI.edit : UI.newRule}
                  </h3>
                </div>
                <div className="rounded-2xl bg-slate-900 p-3 text-white shadow-sm">
                  <WandSparkles className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-5 rounded-[22px] border border-blue-100 bg-white/85 p-4 shadow-[0_18px_45px_-35px_rgba(59,130,246,0.55)]">
                <p className="text-sm leading-7 text-slate-700">
                  {buildRuleSentence(draft)}
                </p>
              </div>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid gap-3 rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-blue-50 p-2 text-blue-700">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {UI.priorityHint}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {UI.applyExistingHint}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {UI.overwriteHint}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-900">
                  {UI.field}
                </Label>
                <Select
                  value={draft.conditionField}
                  disabled={isConstructorLoading || !fieldOptions.length}
                  onValueChange={(value) => {
                    const nextField = value as ConditionField;
                    setPreviewItems([]);
                    setPreviewTotal(0);
                    setPreviewError(null);
                    setLastPreviewSignature(null);
                    setDraft((current) => ({
                      ...current,
                      conditionField: nextField,
                      conditionOperator: getDefaultOperatorForField(nextField),
                      conditionValue: "",
                    }));
                  }}
                >
                  <SelectTrigger className="h-12 rounded-2xl border-slate-200 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {fieldOptions.map((field) => (
                      <SelectItem key={field.value} value={field.value}>
                        {field.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-slate-900">
                    {UI.operator}
                  </Label>
                  <Select
                    value={draft.conditionOperator}
                    disabled={isConstructorLoading || !allowedOperators.length}
                    onValueChange={(value) =>
                      setDraft((current) => ({
                        ...current,
                        conditionOperator: value as ConditionOperator,
                      }))
                    }
                  >
                    <SelectTrigger className="h-12 rounded-2xl border-slate-200 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {allowedOperators.map((operator) => (
                        <SelectItem key={operator.value} value={operator.value}>
                          {operator.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-slate-900">
                    {UI.priority}
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={draft.priority}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        priority:
                          event.target.value === ""
                            ? 0
                            : Number(event.target.value),
                      }))
                    }
                    className="h-12 rounded-2xl border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-900">
                  {draft.conditionField === "contractor_id"
                    ? UI.contractor
                    : draft.conditionField === "payment_amount"
                      ? UI.amount
                      : UI.paymentPurpose}
                </Label>

                {draft.conditionField === "contractor_id" ? (
                  isContractorsLoading && !contractorOptions.length ? (
                    <div className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-500">
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      {UI.loadingContractors}
                    </div>
                  ) : contractorError && !contractorOptions.length ? (
                    <div className="space-y-3 rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                      <p>{contractorError}</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void ensureContractorsLoaded(true)}
                        className="h-8 rounded-xl border-amber-300 bg-white px-3 text-amber-900 hover:bg-amber-100"
                      >
                        {UI.retry}
                      </Button>
                    </div>
                  ) : (
                    <SelectSearch
                      options={contractorOptionsForSelect}
                      value={draft.conditionValue}
                      onValueChange={(value) =>
                        setDraft((current) => ({
                          ...current,
                          conditionValue: value,
                        }))
                      }
                      placeholder={UI.contractorSelectPlaceholder}
                      emptyText={UI.contractorEmpty}
                      searchPlaceholder={UI.contractorSearchPlaceholder}
                      className="h-12 rounded-2xl border-slate-200 bg-white"
                      contentClassName="w-full"
                    />
                  )
                ) : draft.conditionField === "payment_amount" ? (
                  <Input
                    type="text"
                    inputMode="decimal"
                    disabled={isConstructorLoading}
                    value={draft.conditionValue}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        conditionValue: event.target.value.replace(
                          /[^\d,.-\s]/g,
                          "",
                        ),
                      }))
                    }
                    placeholder="Например: 100000,50"
                    className="h-12 rounded-2xl border-slate-200 bg-white"
                  />
                ) : (
                  <Input
                    value={draft.conditionValue}
                    disabled={isConstructorLoading}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        conditionValue: event.target.value,
                      }))
                    }
                    placeholder={UI.textInputPlaceholder}
                    className="h-12 rounded-2xl border-slate-200 bg-white"
                  />
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-900">
                  {UI.action}
                </Label>
                <Select
                  value={draft.actionType}
                  disabled={isConstructorLoading || !actionOptions.length}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      actionType: value as ActionType,
                    }))
                  }
                >
                  <SelectTrigger className="h-12 rounded-2xl border-slate-200 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {actionOptions.map((action) => (
                      <SelectItem key={action.value} value={action.value}>
                        {action.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-900">
                  {UI.ddsArticle}
                </Label>
                <Select
                  value={draft.actionValue || undefined}
                  onValueChange={(value) =>
                    setDraft((current) => ({ ...current, actionValue: value }))
                  }
                  disabled={isDdsLoading || !ddsOptions.length}
                >
                  <SelectTrigger className="h-12 rounded-2xl border-slate-200 bg-white">
                    <SelectValue
                      placeholder={isDdsLoading ? UI.loadingDds : UI.chooseDds}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {ddsOptions.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedDdsOption?.group ? (
                  <p className="text-xs text-slate-500">
                    {selectedDdsOption.group}
                  </p>
                ) : null}
                {!isDdsLoading && !ddsOptions.length ? (
                  <div className="flex items-center justify-between gap-3 rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                    <span>{UI.ddsFailed}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void loadConstructorData()}
                      className="h-8 rounded-xl border-amber-300 bg-white px-3 text-amber-900 hover:bg-amber-100"
                    >
                      {UI.retry}
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="grid gap-3 pt-1">
                <FlagOption
                  checked={draft.isEnabled}
                  onCheckedChange={(value) =>
                    setDraft((current) => ({ ...current, isEnabled: value }))
                  }
                  label={UI.enabled}
                />
                <FlagOption
                  checked={draft.applyToExisting}
                  onCheckedChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      applyToExisting: value,
                    }))
                  }
                  label={UI.applyToExisting}
                />
                <FlagOption
                  checked={draft.overwriteExistingValue}
                  onCheckedChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      overwriteExistingValue: value,
                    }))
                  }
                  label={UI.overwriteFilled}
                />
              </div>

              <div className="flex flex-col gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handlePreview()}
                  disabled={
                    isConstructorLoading ||
                    isPreviewLoading ||
                    Boolean(previewDisabledReason)
                  }
                  className="h-12 rounded-2xl border-slate-200 px-5 font-semibold"
                >
                  {isPreviewLoading ? (
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Eye className="mr-2 h-4 w-4" />
                  )}
                  {UI.previewButton}
                </Button>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                    onClick={() => void handleSave()}
                    disabled={
                      isSaving ||
                      isDdsLoading ||
                      isConstructorLoading ||
                      !ddsOptions.length
                    }
                    className="h-12 flex-1 rounded-2xl font-semibold shadow-[0_18px_34px_-22px_rgba(37,99,235,0.85)]"
                  >
                    {isSaving ? (
                      <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="mr-2 h-4 w-4" />
                    )}
                    {selectedRule ? UI.save : UI.create}
                  </Button>

                  {selectedRule ? (
                    <Button
                      variant="outline"
                      onClick={() => void handleDelete(selectedRule.id)}
                      disabled={deletingRuleId === selectedRule.id}
                      className="h-12 rounded-2xl border-rose-200 px-5 text-rose-700 hover:bg-rose-50 hover:text-rose-700"
                    >
                      {deletingRuleId === selectedRule.id ? (
                        <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="mr-2 h-4 w-4" />
                      )}
                      {UI.delete}
                    </Button>
                  ) : null}
                </div>

                {previewDisabledReason ? (
                  <p className="text-xs leading-5 text-slate-500">
                    {previewDisabledReason}
                  </p>
                ) : null}
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
