"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import {
  ArrowRight,
  CheckCircle2,
  DatabaseZap,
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
  fetchAutomationRuleDdsDirectoryTree,
  fetchAutomationRules,
  previewAutomationRule,
  updateAutomationRule,
  type ActionType,
  type AutomationRule,
  type AutomationRuleDdsTreeItem,
  type AutomationRuleDraftDto,
  type AutomationRulePreviewItem,
  type ConditionField,
  type ConditionOperator,
} from "@/lib/automationRules";
import { cn, formatCurrency } from "@/lib/utils";

interface DdsOption {
  id: string;
  name: string;
  group: string;
}

interface PreviewRow extends AutomationRulePreviewItem {
  currentDdsDirectoryName: string;
  newDdsDirectoryName: string;
  willChange: boolean;
}

const UI = {
  heroBadge: "Автоматизация DDS",
  title:
    "\u041f\u0440\u0430\u0432\u0438\u043b\u0430 \u0430\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0437\u0430\u0446\u0438\u0438",
  subtitle:
    "Автоматически назначайте статьи DDS для новых и уже загруженных операций.",
  addRule:
    "\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u043f\u0440\u0430\u0432\u0438\u043b\u043e",
  activeRules:
    "\u0410\u043a\u0442\u0438\u0432\u043d\u044b\u0435 \u043f\u0440\u0430\u0432\u0438\u043b\u0430",
  previewOps: "\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u0439 \u0432 preview",
  willUpdate:
    "\u0411\u0443\u0434\u0443\u0442 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u044b",
  rules: "\u041f\u0440\u0430\u0432\u0438\u043b\u0430",
  rulesList:
    "\u0421\u043f\u0438\u0441\u043e\u043a \u043f\u0440\u0430\u0432\u0438\u043b",
  refresh: "\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c",
  noRules:
    "\u041f\u0440\u0430\u0432\u0438\u043b \u043f\u043e\u043a\u0430 \u043d\u0435\u0442",
  noRulesText:
    "\u0421\u043e\u0437\u0434\u0430\u0439\u0442\u0435 \u043f\u0435\u0440\u0432\u043e\u0435 \u043f\u0440\u0430\u0432\u0438\u043b\u043e, \u0447\u0442\u043e\u0431\u044b \u0430\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0437\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u0438\u0435 \u0441\u0442\u0430\u0442\u0435\u0439 DDS.",
  applyExisting:
    "\u0421 \u043f\u0435\u0440\u0435\u0441\u0447\u0435\u0442\u043e\u043c \u0441\u0442\u0430\u0440\u044b\u0445 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439",
  onlyNew:
    "\u0422\u043e\u043b\u044c\u043a\u043e \u0434\u043b\u044f \u043d\u043e\u0432\u044b\u0445 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439",
  overwriteAllowed:
    "\u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043d\u0430 \u043f\u0435\u0440\u0435\u0437\u0430\u043f\u0438\u0441\u044c DDS",
  overwriteDisabled:
    "\u0411\u0435\u0437 \u043f\u0435\u0440\u0435\u0437\u0430\u043f\u0438\u0441\u0438 \u0437\u0430\u043f\u043e\u043b\u043d\u0435\u043d\u043d\u043e\u0433\u043e DDS",
  preview:
    "\u041f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440",
  previewTitle:
    "\u041a\u0430\u043a\u0438\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438 \u043f\u043e\u043f\u0430\u0434\u0443\u0442 \u043f\u043e\u0434 \u043f\u0440\u0430\u0432\u0438\u043b\u043e",
  found: "\u041d\u0430\u0439\u0434\u0435\u043d\u043e",
  loadingPreview:
    "\u0417\u0430\u0433\u0440\u0443\u0436\u0430\u0435\u043c \u043f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440...",
  noMatches:
    "\u041f\u043e\u043a\u0430 \u043d\u0435\u0442 \u0441\u043e\u0432\u043f\u0430\u0434\u0435\u043d\u0438\u0439",
  noMatchesText:
    "\u0423\u043a\u0430\u0436\u0438\u0442\u0435 \u0443\u0441\u043b\u043e\u0432\u0438\u0435 \u0438 \u0441\u0442\u0430\u0442\u044c\u044e DDS, \u0447\u0442\u043e\u0431\u044b \u0443\u0432\u0438\u0434\u0435\u0442\u044c \u043f\u043e\u0434\u0445\u043e\u0434\u044f\u0449\u0438\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438.",
  dateAmount: "\u0414\u0430\u0442\u0430 \u0438 \u0441\u0443\u043c\u043c\u0430",
  paymentPurpose:
    "\u041d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u0438\u0435 \u043f\u043b\u0430\u0442\u0435\u0436\u0430",
  currentDds: "\u0422\u0435\u043a\u0443\u0449\u0438\u0439 DDS",
  newDds: "\u041d\u043e\u0432\u044b\u0439 DDS",
  constructor:
    "\u041a\u043e\u043d\u0441\u0442\u0440\u0443\u043a\u0442\u043e\u0440",
  edit: "\u0420\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435",
  newRule:
    "\u041d\u043e\u0432\u043e\u0435 \u043f\u0440\u0430\u0432\u0438\u043b\u043e",
  field: "\u041f\u043e\u043b\u0435",
  operator: "\u041e\u043f\u0435\u0440\u0430\u0442\u043e\u0440",
  priority: "\u041f\u0440\u0438\u043e\u0440\u0438\u0442\u0435\u0442",
  conditionText:
    "\u0422\u0435\u043a\u0441\u0442 \u0443\u0441\u043b\u043e\u0432\u0438\u044f",
  action: "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u0435",
  ddsArticle: "\u0421\u0442\u0430\u0442\u044c\u044f DDS",
  loadingDds:
    "\u0417\u0430\u0433\u0440\u0443\u0436\u0430\u0435\u043c \u0441\u0442\u0430\u0442\u044c\u0438 DDS...",
  chooseDds:
    "\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u0442\u0430\u0442\u044c\u044e DDS",
  ddsFailed:
    "\u0421\u0442\u0430\u0442\u044c\u0438 DDS \u043d\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043b\u0438\u0441\u044c.",
  retry: "\u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u044c",
  enabled:
    "\u041f\u0440\u0430\u0432\u0438\u043b\u043e \u0430\u043a\u0442\u0438\u0432\u043d\u043e",
  applyToExisting:
    "\u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c \u043a \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044e\u0449\u0438\u043c \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044f\u043c",
  overwriteFilled:
    "\u041f\u0435\u0440\u0435\u0437\u0430\u043f\u0438\u0441\u044b\u0432\u0430\u0442\u044c \u0437\u0430\u043f\u043e\u043b\u043d\u0435\u043d\u043d\u044b\u0439 DDS",
  save: "\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c",
  create:
    "\u0421\u043e\u0437\u0434\u0430\u0442\u044c \u043f\u0440\u0430\u0432\u0438\u043b\u043e",
  delete: "\u0423\u0434\u0430\u043b\u0438\u0442\u044c",
  contains: "\u0421\u043e\u0434\u0435\u0440\u0436\u0438\u0442",
  notContains: "\u041d\u0435 \u0441\u043e\u0434\u0435\u0440\u0436\u0438\u0442",
  assignDds:
    "\u041d\u0430\u0437\u043d\u0430\u0447\u0438\u0442\u044c \u0441\u0442\u0430\u0442\u044c\u044e DDS",
  notSelected: "\u041d\u0435 \u0432\u044b\u0431\u0440\u0430\u043d\u043e",
  ddsShort: "\u0421\u0442\u0430\u0442\u044c\u044f DDS",
  emptyValue:
    "\u0437\u043d\u0430\u0447\u0435\u043d\u0438\u0435 \u043d\u0435 \u0443\u043a\u0430\u0437\u0430\u043d\u043e",
  willBeUpdated:
    "\u0411\u0443\u0434\u0435\u0442 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u043e",
  noChanges:
    "\u0411\u0435\u0437 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0439",
  enterCondition:
    "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0442\u0435\u043a\u0441\u0442 \u0443\u0441\u043b\u043e\u0432\u0438\u044f",
  chooseDdsToast:
    "\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u0442\u0430\u0442\u044c\u044e DDS",
  loadDdsError:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u0441\u0442\u0430\u0442\u044c\u0438 DDS",
  loadDdsErrorText:
    "\u041f\u0440\u043e\u0432\u0435\u0440\u044c\u0442\u0435 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u043e\u0441\u0442\u044c \u0441\u043f\u0440\u0430\u0432\u043e\u0447\u043d\u0438\u043a\u0430 DDS.",
  loadRulesError:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u043f\u0440\u0430\u0432\u0438\u043b\u0430",
  tryLater:
    "\u041f\u043e\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u043e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u0442\u0440\u0430\u043d\u0438\u0446\u0443 \u043f\u043e\u0437\u0436\u0435.",
  previewError:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u043b\u0443\u0447\u0438\u0442\u044c \u043f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440.",
  saveError:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043f\u0440\u0430\u0432\u0438\u043b\u043e",
  doLater:
    "\u041f\u043e\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u0432\u044b\u043f\u043e\u043b\u043d\u0438\u0442\u044c \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u043f\u043e\u0437\u0436\u0435.",
  updated:
    "\u041f\u0440\u0430\u0432\u0438\u043b\u043e \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u043e",
  created:
    "\u041f\u0440\u0430\u0432\u0438\u043b\u043e \u0441\u043e\u0437\u0434\u0430\u043d\u043e",
  updatedOps:
    "\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u043e \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439",
  newOnlyText:
    "\u041f\u0440\u0430\u0432\u0438\u043b\u043e \u0431\u0443\u0434\u0435\u0442 \u043f\u0440\u0438\u043c\u0435\u043d\u044f\u0442\u044c\u0441\u044f \u043a \u043d\u043e\u0432\u044b\u043c \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u044f\u043c.",
  deleted:
    "\u041f\u0440\u0430\u0432\u0438\u043b\u043e \u0443\u0434\u0430\u043b\u0435\u043d\u043e",
} as const;

const CONDITION_FIELDS: Array<{ value: ConditionField; label: string }> = [
  { value: "payment_purpose", label: UI.paymentPurpose },
];

const OPERATORS: Array<{ value: ConditionOperator; label: string }> = [
  { value: "contains", label: UI.contains },
  { value: "not_contains", label: UI.notContains },
];

const ACTIONS: Array<{ value: ActionType; label: string }> = [
  { value: "assign_dds_directory", label: UI.assignDds },
];

const sortRules = (a: AutomationRule, b: AutomationRule) =>
  a.priority - b.priority ||
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

const getNextPriority = (rules: AutomationRule[]) => {
  if (!rules.length) return 10;
  return Math.max(...rules.map((rule) => rule.priority)) + 10;
};

const createEmptyDraft = (
  priority: number,
  ddsOptions: DdsOption[],
): AutomationRuleDraftDto => ({
  conditionField: "payment_purpose",
  conditionOperator: "contains",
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
  conditionValue: draft.conditionValue.trim(),
  priority:
    Number.isFinite(draft.priority) && draft.priority >= 0 ? draft.priority : 0,
});

const getConditionLabel = (value: ConditionField) =>
  CONDITION_FIELDS.find((field) => field.value === value)?.label ?? value;

const getOperatorLabel = (value: ConditionOperator) =>
  OPERATORS.find((operator) => operator.value === value)?.label.toLowerCase() ??
  value;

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

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return fallback;
};

const flattenDdsTree = (
  items: AutomationRuleDdsTreeItem[],
  path: string[] = [],
): DdsOption[] => {
  return items.flatMap((item) => {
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
};

const normalizeDdsOptions = (items: AutomationRuleDdsTreeItem[]) => {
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
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AutomationRuleDraftDto>(
    createEmptyDraft(10, []),
  );
  const [previewItems, setPreviewItems] = useState<AutomationRulePreviewItem[]>(
    [],
  );
  const [isRulesLoading, setIsRulesLoading] = useState(true);
  const [isDdsLoading, setIsDdsLoading] = useState(true);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const ddsOptionsRef = useRef<DdsOption[]>([]);
  const rulesRef = useRef<AutomationRule[]>([]);
  const selectedRuleIdRef = useRef<string | null>(null);

  const selectedRule = rules.find((rule) => rule.id === selectedRuleId) ?? null;
  const selectedDdsOption =
    ddsOptions.find((option) => option.id === draft.actionValue) ?? null;

  const getDdsName = (id: string | null) => {
    if (!id) return UI.notSelected;
    return ddsOptions.find((option) => option.id === id)?.name ?? UI.ddsShort;
  };

  const buildRuleSentence = (currentDraft: AutomationRuleDraftDto) => {
    const conditionValue = currentDraft.conditionValue.trim() || UI.emptyValue;
    return `\u0415\u0441\u043b\u0438 ${getConditionLabel(currentDraft.conditionField).toLowerCase()} ${getOperatorLabel(currentDraft.conditionOperator)} "${conditionValue}", \u043d\u0430\u0437\u043d\u0430\u0447\u0438\u0442\u044c \u0441\u0442\u0430\u0442\u044c\u044e \u00ab${getDdsName(currentDraft.actionValue)}\u00bb.`;
  };

  const previewRows: PreviewRow[] = previewItems.map((item) => ({
    ...item,
    currentDdsDirectoryName: getDdsName(item.currentDdsDirectoryId),
    newDdsDirectoryName: getDdsName(item.newDdsDirectoryId),
    willChange: item.currentDdsDirectoryId !== item.newDdsDirectoryId,
  }));

  const previewChangedCount = previewRows.filter(
    (item) => item.willChange,
  ).length;

  const openCreateMode = useCallback((rulesSnapshot: AutomationRule[] = rulesRef.current) => {
    selectedRuleIdRef.current = null;
    setSelectedRuleId(null);
    setDraft(
      createEmptyDraft(getNextPriority(rulesSnapshot), ddsOptionsRef.current),
    );
  }, []);

  const selectRule = useCallback((rule: AutomationRule) => {
    selectedRuleIdRef.current = rule.id;
    setSelectedRuleId(rule.id);
    setDraft(mapRuleToDraft(rule));
  }, []);

  const loadDdsOptions = useCallback(async () => {
    setIsDdsLoading(true);
    try {
      const tree = await fetchAutomationRuleDdsDirectoryTree();
      const nextOptions = normalizeDdsOptions(tree);
      ddsOptionsRef.current = nextOptions;
      setDdsOptions(nextOptions);
      setDraft((current) => {
        if (current.actionValue || !nextOptions.length) {
          return current;
        }
        return { ...current, actionValue: nextOptions[0].id };
      });
    } catch (error) {
      toast.error(UI.loadDdsError, {
        description: getErrorMessage(error, UI.loadDdsErrorText),
      });
    } finally {
      setIsDdsLoading(false);
    }
  }, []);

  const loadRules = useCallback(
    async (nextSelectedId?: string | null) => {
      setIsRulesLoading(true);
      try {
        const nextRules = (await fetchAutomationRules()).sort(sortRules);
        const targetSelectedId =
          typeof nextSelectedId !== "undefined"
            ? nextSelectedId
            : selectedRuleIdRef.current;

        rulesRef.current = nextRules;
        setRules(nextRules);

        if (targetSelectedId) {
          const matchedRule = nextRules.find(
            (rule) => rule.id === targetSelectedId,
          );
          if (matchedRule) {
            selectRule(matchedRule);
          } else {
            openCreateMode(nextRules);
          }
          return;
        }

        if (typeof nextSelectedId !== "undefined" || !nextRules.length) {
          openCreateMode(nextRules);
        }
      } catch (error) {
        toast.error(UI.loadRulesError, {
          description: getErrorMessage(error, UI.tryLater),
        });
        rulesRef.current = [];
        setRules([]);
        openCreateMode([]);
      } finally {
        setIsRulesLoading(false);
      }
    },
    [openCreateMode, selectRule],
  );

  useEffect(() => {
    void loadDdsOptions();
    void loadRules(null);
  }, [loadDdsOptions, loadRules]);

  useEffect(() => {
    if (selectedRuleId || draft.actionValue || !ddsOptions.length) {
      return;
    }
    setDraft((current) => ({ ...current, actionValue: ddsOptions[0].id }));
  }, [ddsOptions, draft.actionValue, selectedRuleId]);

  useEffect(() => {
    const payload = normalizeDraft(draft);
    if (!payload.conditionValue || !payload.actionValue) {
      setPreviewItems([]);
      setPreviewError(null);
      setIsPreviewLoading(false);
      return;
    }

    let isMounted = true;
    const timeoutId = window.setTimeout(async () => {
      setIsPreviewLoading(true);
      try {
        const response = await previewAutomationRule(payload);
        if (!isMounted) {
          return;
        }
        setPreviewItems(response.items ?? []);
        setPreviewError(null);
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setPreviewItems([]);
        setPreviewError(getErrorMessage(error, UI.previewError));
      } finally {
        if (isMounted) {
          setIsPreviewLoading(false);
        }
      }
    }, 350);

    return () => {
      isMounted = false;
      window.clearTimeout(timeoutId);
    };
  }, [draft]);

  const handleSave = async () => {
    const payload = normalizeDraft(draft);
    if (!payload.conditionValue) {
      toast.error(UI.enterCondition);
      return;
    }
    if (!payload.actionValue) {
      toast.error(UI.chooseDdsToast);
      return;
    }

    setIsSaving(true);
    try {
      const response = selectedRule
        ? await updateAutomationRule(selectedRule.id, payload)
        : await createAutomationRule(payload);

      await loadRules(response.id);

      toast.success(selectedRule ? UI.updated : UI.created, {
        description: response.appliedToExisting
          ? `${UI.updatedOps}: ${response.updatedExistingCount}.`
          : UI.newOnlyText,
      });
    } catch (error) {
      toast.error(UI.saveError, {
        description: getErrorMessage(error, UI.doLater),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedRule) {
      return;
    }

    setIsDeleting(true);
    try {
      await deleteAutomationRule(selectedRule.id);
      await loadRules(null);
      toast.success(UI.deleted);
    } catch (error) {
      toast.error(
        "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0443\u0434\u0430\u043b\u0438\u0442\u044c \u043f\u0440\u0430\u0432\u0438\u043b\u043e",
        {
          description: getErrorMessage(error, UI.doLater),
        },
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRefresh = async () => {
    await Promise.all([
      loadRules(selectedRuleId ?? undefined),
      loadDdsOptions(),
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
          value={isPreviewLoading ? "..." : String(previewRows.length)}
          tone="amber"
        />
        <MetricCard
          icon={CheckCircle2}
          label={UI.willUpdate}
          value={isPreviewLoading ? "..." : String(previewChangedCount)}
          tone="emerald"
        />
      </div>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.5fr)_420px]">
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
                  return (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => selectRule(rule)}
                      className={cn(
                        "group w-full rounded-[28px] border p-5 text-left transition duration-200",
                        isSelected
                          ? "border-blue-200 bg-white shadow-[0_22px_55px_-35px_rgba(59,130,246,0.52)] ring-1 ring-blue-100"
                          : "bg-white/92 border-white shadow-sm hover:-translate-y-0.5 hover:shadow-[0_20px_48px_-32px_rgba(15,23,42,0.34)]",
                      )}
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge className="rounded-full border-0 bg-slate-900 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white">
                              Priority {rule.priority}
                            </Badge>
                            <Badge
                              variant="outline"
                              className="rounded-full border-slate-200 bg-slate-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-slate-600"
                            >
                              {rule.applyToExisting
                                ? UI.applyExisting
                                : UI.onlyNew}
                            </Badge>
                          </div>

                          <p className="max-w-3xl text-[15px] leading-7 text-slate-700">
                            {buildRuleSentence(mapRuleToDraft(rule))}
                          </p>

                          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                              {rule.overwriteExistingValue
                                ? UI.overwriteAllowed
                                : UI.overwriteDisabled}
                            </span>
                            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                              {formatRuleDate(rule.createdAt)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-slate-400 transition group-hover:text-slate-700">
                          <PencilLine className="h-4 w-4" />
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      </div>
                    </button>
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
                  {isPreviewLoading ? "..." : previewRows.length}
                </p>
              </div>
            </div>

            {previewError ? (
              <div className="mt-6 rounded-[22px] border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
                {previewError}
              </div>
            ) : null}

            <div className="mt-6 overflow-hidden rounded-[26px] border border-slate-200">
              <div className="hidden grid-cols-[120px_140px_minmax(220px,1fr)_210px_210px] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 lg:grid">
                <div>ID</div>
                <div>{UI.dateAmount}</div>
                <div>{UI.paymentPurpose}</div>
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
                      className="grid gap-4 border-b border-slate-100 px-5 py-4 last:border-b-0 lg:grid-cols-[120px_140px_minmax(220px,1fr)_210px_210px]"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 lg:hidden">
                          ID
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {item.id}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 lg:hidden">
                          {UI.dateAmount}
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {formatPreviewDate(item.paymentDate)}
                        </p>
                        <p className="text-sm text-slate-500">
                          {formatCurrency(item.paymentAmount)}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 lg:hidden">
                          {UI.paymentPurpose}
                        </p>
                        <p className="text-sm leading-6 text-slate-700">
                          {item.whatPayingFor}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 lg:hidden">
                          {UI.currentDds}
                        </p>
                        <p className="text-sm font-medium text-slate-700">
                          {item.currentDdsDirectoryName}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 lg:hidden">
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
              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-900">
                  {UI.field}
                </Label>
                <Select
                  value={draft.conditionField}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      conditionField: value as ConditionField,
                    }))
                  }
                >
                  <SelectTrigger className="h-12 rounded-2xl border-slate-200 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDITION_FIELDS.map((field) => (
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
                      {OPERATORS.map((operator) => (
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
                        priority: Number(event.target.value),
                      }))
                    }
                    className="h-12 rounded-2xl border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-900">
                  {UI.conditionText}
                </Label>
                <Input
                  value={draft.conditionValue}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      conditionValue: event.target.value,
                    }))
                  }
                  placeholder="OZON"
                  className="h-12 rounded-2xl border-slate-200 bg-white"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-900">
                  {UI.action}
                </Label>
                <Select
                  value={draft.actionType}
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
                    {ACTIONS.map((action) => (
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
                      onClick={() => void loadDdsOptions()}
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

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <Button
                  onClick={() => void handleSave()}
                  disabled={isSaving || isDdsLoading || !ddsOptions.length}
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
                    onClick={() => void handleDelete()}
                    disabled={isDeleting}
                    className="h-12 rounded-2xl border-rose-200 px-5 text-rose-700 hover:bg-rose-50 hover:text-rose-700"
                  >
                    {isDeleting ? (
                      <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}
                    {UI.delete}
                  </Button>
                ) : null}
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

