"use client";

import TransactionLogTable from "@/components/Tables/TransactionLog/TransactionLogTable";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  TransactionLogData,
  TransactionLogDataModifyState,
  AdditionalDataTransaction,
} from "@/types/types";
import {
  createTransactions,
  deleteTransactions,
  fetchTransactionData,
  fetchAdditionalDataTransactions,
  fetchTransactionDataWithDate,
  getDirectionDisplayName,
  importTransactionExcel,
  importTransactionTxt,
  prepareTransactionPayload,
  resolveDirectionIdForSave,
  updateTransactions,
} from "@/lib/transaction";
import { getDdsDirectoryDisplayName } from "@/lib/ddsDirectorySystem";
import { Card } from "@/components/ui/card";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import Filters from "../TransactionLog/Filters/Filters";
import type { TransactionFiltersUI } from "../TransactionLog/Filters/Filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BulkEditModal from "@/components/Modals/TransactionLog/BulkEditModal";
import TransactionEditModal from "@/components/Modals/TransactionLog/TransactionEditModal";
import { toast } from "sonner";
import DateRangeFilter from "@/components/DateRange/DateRangeFilter";
import { useFloatingTableHeader } from "@/hooks/useFloatingTableHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { formatCurrency } from "@/lib/utils";

export enum statusData {
  unchanged = "unchanged",
  added = "added",
  edited = "edited",
  deleted = "deleted",
}

type JournalSource = "transactions" | "onec";
const JOURNAL_TABLE_HEADER_DOCK_EVENT = "journalTableHeaderDockedChange";
const ONE_C_JOURNAL_HEADER_HEIGHT = 44;

const getJournalFloatingHeaderTop = () => {
  if (typeof document === "undefined") {
    return 0;
  }

  const appHeader = document.querySelector<HTMLElement>("body header");
  if (!appHeader) {
    return 0;
  }

  const headerRect = appHeader.getBoundingClientRect();

  if (headerRect.bottom <= 0 || headerRect.top > 96) {
    return 0;
  }

  return appHeader.dataset.appHeaderCompact === "true"
    ? Math.ceil(headerRect.top)
    : Math.ceil(headerRect.bottom + 6);
};
// import {
//   Paperclip,
//   FileSpreadsheet,
//   FileText,

// } from "lucide-react";
import {
  Plus,
  Database,
  FileSpreadsheet,
  FileText,
  Trash2,
  Layers,
  Paperclip,
  ArrowDownRight,
  ArrowUpRight,
  CircleAlert,
  Filter,
  RefreshCw,
} from "lucide-react";
import { getOneCEntries, type OneCEntryRow } from "@/lib/oneCIntegrationApi";

const UI = {
  heroEyebrow:
    "\u0424\u0438\u043d\u0430\u043d\u0441\u043e\u0432\u044b\u0439 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u043e\u043d\u043d\u044b\u0439 \u0436\u0443\u0440\u043d\u0430\u043b",
  heroTitle:
    "\u0416\u0443\u0440\u043d\u0430\u043b \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439",
  heroDescription:
    "\u0415\u0434\u0438\u043d\u043e\u0435 \u043f\u0440\u043e\u0441\u0442\u0440\u0430\u043d\u0441\u0442\u0432\u043e \u0434\u043b\u044f \u043f\u043e\u0438\u0441\u043a\u0430, \u0440\u0443\u0447\u043d\u043e\u0439 \u043f\u0440\u0430\u0432\u043a\u0438 \u0438 \u0438\u043c\u043f\u043e\u0440\u0442\u0430 \u0434\u0435\u043d\u0435\u0436\u043d\u044b\u0445 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439 \u0432 \u0441\u0442\u0438\u043b\u0435 \u0432\u0441\u0435\u0439 \u043f\u043b\u0430\u0442\u0444\u043e\u0440\u043c\u044b.",
  allPeriod:
    "\u0417\u0430 \u0432\u0435\u0441\u044c \u043f\u0435\u0440\u0438\u043e\u0434",
  currentView:
    "\u0422\u0435\u043a\u0443\u0449\u0438\u0439 \u0441\u0440\u0435\u0437",
  activeFilters:
    "\u0410\u043a\u0442\u0438\u0432\u043d\u044b\u0435 \u0444\u0438\u043b\u044c\u0442\u0440\u044b",
  filteredOperations:
    "\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u0439 \u0432 \u0432\u044b\u0431\u043e\u0440\u043a\u0435",
  selectedOperations:
    "\u0412\u044b\u0431\u0440\u0430\u043d\u043e \u0437\u0430\u043f\u0438\u0441\u0435\u0439",
  incoming:
    "\u041f\u043e\u0441\u0442\u0443\u043f\u043b\u0435\u043d\u0438\u044f",
  outgoing: "\u0421\u043f\u0438\u0441\u0430\u043d\u0438\u044f",
  operationsSection:
    "\u041e\u043f\u0435\u0440\u0430\u0446\u0438\u0438 \u0438 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044f",
  actionsTitle:
    "\u0411\u044b\u0441\u0442\u0440\u044b\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044f",
  operationsHint:
    "\u0414\u0432\u043e\u0439\u043d\u043e\u0439 \u043a\u043b\u0438\u043a \u043f\u043e \u0441\u0442\u0440\u043e\u043a\u0435 \u0438\u043b\u0438 \u0442\u0430\u043f \u043f\u043e \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0435 \u043e\u0442\u043a\u0440\u044b\u0432\u0430\u0435\u0442 \u043c\u043e\u0434\u0430\u043b\u043a\u0443, \u0430 \u0441\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435 \u043f\u0440\u0438\u043c\u0435\u043d\u044f\u0435\u0442\u0441\u044f \u0441\u0440\u0430\u0437\u0443.",
  filtersTitle: "\u0424\u0438\u043b\u044c\u0442\u0440\u044b",
  filtersPrefix: "\u0410\u043a\u0442\u0438\u0432\u043d\u043e: ",
  tableSurface:
    "\u041f\u043e\u0434\u0441\u0432\u0435\u0447\u0435\u043d\u043d\u044b\u0435 \u0441\u0442\u0440\u043e\u043a\u0438 \u043f\u043e\u043c\u043e\u0433\u0430\u044e\u0442 \u0431\u044b\u0441\u0442\u0440\u0435\u0435 \u0441\u043a\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0436\u0443\u0440\u043d\u0430\u043b.",
};

const NO_DATA_LABEL =
  "\u0414\u0430\u043d\u043d\u044b\u0435 \u043e\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u044e\u0442";
const TRANSACTION_EXPORT_HEADERS = [
  "Дата платежа ДДС",
  "Счет",
  "Статья",
  "Направление",
  "Период ОПиУ",
  "Сумма",
  "Налоговая ставка",
  "Контрагент",
  "За что платим",
  "Комментарий",
] as const;
const TRANSACTION_EXPORT_COLUMN_WIDTHS = [
  { wch: 18 },
  { wch: 24 },
  { wch: 26 },
  { wch: 22 },
  { wch: 16 },
  { wch: 16 },
  { wch: 18 },
  { wch: 24 },
  { wch: 30 },
  { wch: 30 },
];

const normalizeSearchValue = (value: string | number | null | undefined) =>
  String(value ?? "")
    .toLocaleLowerCase("ru-RU")
    .replace(/\s+/g, " ")
    .trim();

const formatPeriodLabel = (dateFrom: Date | null, dateTo: Date | null) => {
  if (!dateFrom || !dateTo) {
    return UI.allPeriod;
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatRange(dateFrom, dateTo);
};

const formatExportDate = (value: string | null) => {
  if (!value) {
    return "";
  }

  return new Intl.DateTimeFormat("ru-RU").format(new Date(value));
};

const formatApiBoundaryDate = (
  value: Date | null,
  boundary: "start" | "end",
) => {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  if (boundary === "start") {
    date.setHours(0, 0, 0, 0);
  } else {
    date.setHours(23, 59, 59, 999);
  }

  return date.toISOString();
};

const formatOneCDate = (value?: string | null) => {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("ru-RU").format(date);
};

const getOneCDocumentLabel = (entry: OneCEntryRow) =>
  entry.document_number?.trim() || entry.registrar?.trim() || "—";

const getOneCStatusLabel = (entry: OneCEntryRow) => {
  if (entry.error_message?.trim()) {
    return "Ошибка";
  }

  return entry.posting_status?.trim() || "Загружено";
};

const ONE_C_ENTRIES_ERROR_TOAST_ID = "one-c-entries-load-error";
const ONE_C_ENTRIES_PAGE_SIZE = 100;

const mapTransactionRows = (
  rows: TransactionLogData[],
): TransactionLogDataModifyState[] =>
  rows.map((transaction) => ({
    ...transaction,
    isEditing: false,
    isSelected: false,
    status: statusData.unchanged,
  }));

export default function TransactionLog() {
  const [data, setData] = useState<TransactionLogDataModifyState[]>([]);
  const [additionalData, setAdditionalData] = useState<
    Partial<AdditionalDataTransaction>
  >({});
  const [dateRange, setDateRange] = useState<{
    dateFrom: Date | null;
    dateTo: Date | null;
  }>({ dateFrom: null, dateTo: null });
  const [filters, setFilters] = useState<Partial<TransactionFiltersUI>>({
    dateFrom: null,
    dateTo: null,
    accountId: null,
    ddsDirectoryId: null,
    typeOfPayment: null,
    searchQuery: null,
  });
  const [isLoading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState<
    string | null
  >(null);
  const [journalSource, setJournalSource] =
    useState<JournalSource>("transactions");
  const [oneCEntries, setOneCEntries] = useState<OneCEntryRow[]>([]);
  const [oneCEntriesTotal, setOneCEntriesTotal] = useState(0);
  const [oneCEntriesPage, setOneCEntriesPage] = useState(1);
  const [isOneCEntriesLoading, setIsOneCEntriesLoading] = useState(false);
  const [isOneCEntriesLoadingMore, setIsOneCEntriesLoadingMore] =
    useState(false);
  const [oneCSearchQuery, setOneCSearchQuery] = useState("");
  const [oneCAccountQuery, setOneCAccountQuery] = useState("");
  const selectedIds = data.filter((d) => d.isSelected).map((d) => d.id);
  const selectedCount = selectedIds.length;
  const selectedTransactions = data.filter(
    (item) => item.isSelected && !item.isDeleted,
  );
  const isBusy = isLoading || isSaving;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const txtFileInputRef = useRef<HTMLInputElement>(null);
  const oneCEntriesAppendInFlightRef = useRef(false);
  const oneCEntriesRequestSeqRef = useRef(0);

  const loadJournalData = useCallback(async () => {
    try {
      setLoading(true);

      const transactionDataPromise =
        dateRange.dateFrom && dateRange.dateTo
          ? fetchTransactionDataWithDate(
              dateRange.dateFrom,
              dateRange.dateTo,
            ).then((result) => result.transactions)
          : fetchTransactionData();
      const [resultData, nextAdditionalData] = await Promise.all([
        transactionDataPromise,
        fetchAdditionalDataTransactions(),
      ]);

      setData(mapTransactionRows(resultData));
      setAdditionalData(nextAdditionalData);
    } catch (error) {
      console.error("TransactionLog fetchData error:", error);
    } finally {
      setLoading(false);
    }
  }, [dateRange.dateFrom, dateRange.dateTo]);

  useEffect(() => {
    void loadJournalData();
  }, [loadJournalData]);

  const loadOneCEntries = useCallback(
    async (options?: { page?: number; append?: boolean }) => {
      const page = options?.page ?? 1;
      const append = Boolean(options?.append);

      if (append && oneCEntriesAppendInFlightRef.current) {
        return;
      }

      const requestSeq = oneCEntriesRequestSeqRef.current + 1;
      oneCEntriesRequestSeqRef.current = requestSeq;

      try {
        if (append) {
          oneCEntriesAppendInFlightRef.current = true;
          setIsOneCEntriesLoadingMore(true);
        } else {
          setIsOneCEntriesLoading(true);
        }

        const result = await getOneCEntries({
          page,
          pageSize: ONE_C_ENTRIES_PAGE_SIZE,
          dateFrom: formatApiBoundaryDate(dateRange.dateFrom, "start"),
          dateTo: formatApiBoundaryDate(dateRange.dateTo, "end"),
          search: oneCSearchQuery.trim() || undefined,
          account: oneCAccountQuery.trim() || undefined,
        });

        if (requestSeq !== oneCEntriesRequestSeqRef.current) {
          return;
        }

        setOneCEntries((current) => {
          if (!append) {
            return result.items;
          }

          const existingIds = new Set(current.map((entry) => entry.id));
          const nextItems = result.items.filter(
            (entry) => !existingIds.has(entry.id),
          );

          return [...current, ...nextItems];
        });
        setOneCEntriesTotal(result.total);
        setOneCEntriesPage(page);
      } catch (error) {
        const message =
          error instanceof Error && error.message.trim()
            ? error.message.trim()
            : "Не удалось загрузить проводки 1С.";

        if (!append) {
          setOneCEntries([]);
          setOneCEntriesTotal(0);
          setOneCEntriesPage(1);
        }

        toast.error("Проводки 1С не загружены", {
          id: ONE_C_ENTRIES_ERROR_TOAST_ID,
          description: message,
        });
      } finally {
        if (append) {
          oneCEntriesAppendInFlightRef.current = false;
        }

        setIsOneCEntriesLoading(false);
        setIsOneCEntriesLoadingMore(false);
      }
    },
    [dateRange.dateFrom, dateRange.dateTo, oneCAccountQuery, oneCSearchQuery],
  );

  useEffect(() => {
    if (journalSource !== "onec") {
      return;
    }

    void loadOneCEntries();
  }, [journalSource, loadOneCEntries]);

  const hasMoreOneCEntries = oneCEntries.length < oneCEntriesTotal;

  const loadMoreOneCEntries = useCallback(async () => {
    if (
      journalSource !== "onec" ||
      isOneCEntriesLoading ||
      isOneCEntriesLoadingMore ||
      !hasMoreOneCEntries
    ) {
      return;
    }

    await loadOneCEntries({
      page: oneCEntriesPage + 1,
      append: true,
    });
  }, [
    hasMoreOneCEntries,
    isOneCEntriesLoading,
    isOneCEntriesLoadingMore,
    journalSource,
    loadOneCEntries,
    oneCEntriesPage,
  ]);

  const resolveDirectionId = useCallback(
    (directionId: string | null | undefined) =>
      resolveDirectionIdForSave(directionId, additionalData.directions),
    [additionalData.directions],
  );
  const handleImportClick = () => fileInputRef.current?.click();

  const handleTxtImportClick = () => txtFileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await importTransactionExcel(file);
      await loadJournalData();
    } catch {
      toast.error(
        "\u041e\u0448\u0438\u0431\u043a\u0430 \u0438\u043c\u043f\u043e\u0440\u0442\u0430 Excel",
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleTxtFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);

    try {
      const result = await importTransactionTxt(file);

      if (result !== "success") {
        return;
      }

      await loadJournalData();
    } catch (error) {
      console.error("handleTxtFileChange error:", error);
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  const filteredData = useMemo(() => {
    const normalizedSearchQuery = normalizeSearchValue(filters.searchQuery);

    return data
      .filter((item) => {
        if (item.isDeleted) {
          return false;
        }

        if (filters.accountId && item.accountId !== filters.accountId) {
          return false;
        }

        if (
          filters.ddsDirectoryId &&
          item.ddsDirectoryId !== filters.ddsDirectoryId
        ) {
          return false;
        }

        const matchedDds = additionalData.ddsDirectory?.find(
          (dds) => dds.id === item.ddsDirectoryId,
        );

        if (filters.typeOfPayment) {
          if (matchedDds?.typeOfPayment !== filters.typeOfPayment) {
            return false;
          }
        }

        if (normalizedSearchQuery) {
          const accountName =
            additionalData.accounts?.find(
              (account) => account.id === item.accountId,
            )?.name ?? NO_DATA_LABEL;

          const ddsName = matchedDds
            ? getDdsDirectoryDisplayName(matchedDds)
            : NO_DATA_LABEL;

          const directionName = getDirectionDisplayName(
            additionalData.directions,
            item.directionsId,
          );

          const taxRateValue =
            additionalData.taxRate?.find((tax) => tax.id === item.taxRateId)
              ?.value ?? NO_DATA_LABEL;

          const contractorName =
            additionalData.contractors?.find(
              (contractor) => contractor.id === item.contractorsId,
            )?.name ?? NO_DATA_LABEL;

          const searchableText = [
            new Date(item.paymentDate).toLocaleDateString("ru-RU"),
            accountName,
            ddsName,
            directionName,
            item.periodOpu
              ? new Date(item.periodOpu).toLocaleDateString("ru-RU")
              : NO_DATA_LABEL,
            item.paymentAmount,
            formatCurrency(item.paymentAmount),
            String(taxRateValue),
            contractorName,
            item.whatPayingFor || NO_DATA_LABEL,
            item.comment || NO_DATA_LABEL,
          ]
            .map((value) => normalizeSearchValue(value))
            .join(" ");

          if (!searchableText.includes(normalizedSearchQuery)) {
            return false;
          }
        }

        return true;
      })
      .sort(
        (a, b) =>
          new Date(a.paymentDate).getTime() - new Date(b.paymentDate).getTime(),
      );
  }, [
    additionalData.accounts,
    additionalData.contractors,
    additionalData.ddsDirectory,
    additionalData.directions,
    additionalData.taxRate,
    data,
    filters.accountId,
    filters.ddsDirectoryId,
    filters.searchQuery,
    filters.typeOfPayment,
  ]);

  const activeFilterPills = useMemo(() => {
    const items: string[] = [];

    if (filters.accountId) {
      const accountName =
        additionalData.accounts?.find((item) => item.id === filters.accountId)
          ?.name ?? filters.accountId;
      items.push(`\u0421\u0447\u0435\u0442: ${accountName}`);
    }

    if (filters.ddsDirectoryId) {
      const ddsName =
        getDdsDirectoryDisplayName(
          additionalData.ddsDirectory?.find(
            (item) => item.id === filters.ddsDirectoryId,
          ),
        ) || filters.ddsDirectoryId;
      items.push(`DDS: ${ddsName}`);
    }

    if (filters.typeOfPayment) {
      items.push(
        filters.typeOfPayment === "Incoming"
          ? "\u0422\u0438\u043f: \u041f\u043e\u0441\u0442\u0443\u043f\u043b\u0435\u043d\u0438\u0435"
          : "\u0422\u0438\u043f: \u0420\u0430\u0441\u0445\u043e\u0434",
      );
    }

    if (filters.searchQuery) {
      items.push(`\u041f\u043e\u0438\u0441\u043a: ${filters.searchQuery}`);
    }

    return items;
  }, [
    additionalData.accounts,
    additionalData.ddsDirectory,
    filters.accountId,
    filters.ddsDirectoryId,
    filters.searchQuery,
    filters.typeOfPayment,
  ]);

  const oneCActiveFilterPills = useMemo(() => {
    const items: string[] = [];

    if (oneCAccountQuery.trim()) {
      items.push(`Счет 1С: ${oneCAccountQuery.trim()}`);
    }

    if (oneCSearchQuery.trim()) {
      items.push(`Поиск 1С: ${oneCSearchQuery.trim()}`);
    }

    return items;
  }, [oneCAccountQuery, oneCSearchQuery]);

  const periodLabel = useMemo(
    () => formatPeriodLabel(dateRange.dateFrom, dateRange.dateTo),
    [dateRange.dateFrom, dateRange.dateTo],
  );

  const editingTransaction = useMemo(
    () =>
      editingTransactionId
        ? (data.find(
            (item) => item.id === editingTransactionId && !item.isDeleted,
          ) ?? null)
        : null,
    [data, editingTransactionId],
  );

  useEffect(() => {
    if (editingTransactionId && !editingTransaction) {
      setEditingTransactionId(null);
    }
  }, [editingTransaction, editingTransactionId]);

  const summary = useMemo(() => {
    return filteredData.reduce(
      (acc, item) => {
        const amount = Number(item.paymentAmount || 0);
        const paymentType = additionalData.ddsDirectory?.find(
          (dds) => dds.id === item.ddsDirectoryId,
        )?.typeOfPayment;

        if (paymentType === "Incoming") {
          acc.incoming += amount;
        }

        if (paymentType === "Outcoming") {
          acc.outgoing += amount;
        }

        return acc;
      },
      {
        incoming: 0,
        outgoing: 0,
      },
    );
  }, [additionalData.ddsDirectory, filteredData]);

  const oneCSummary = useMemo(
    () => oneCEntries.reduce((acc, item) => acc + Number(item.amount ?? 0), 0),
    [oneCEntries],
  );

  const visibleFilterPills =
    journalSource === "onec" ? oneCActiveFilterPills : activeFilterPills;

  const hasActiveFilters =
    visibleFilterPills.length > 0 ||
    Boolean(dateRange.dateFrom && dateRange.dateTo);

  const exportToExcel = async () => {
    const exportRows = filteredData.map((item) => ({
      "Дата платежа ДДС": formatExportDate(item.paymentDate),
      Счет:
        additionalData.accounts?.find(
          (account) => account.id === item.accountId,
        )?.name ?? "",
      Статья:
        getDdsDirectoryDisplayName(
          additionalData.ddsDirectory?.find(
            (dds) => dds.id === item.ddsDirectoryId,
          ),
        ) || "",
      Направление: getDirectionDisplayName(
        additionalData.directions,
        item.directionsId,
      ),
      "Период ОПиУ": formatExportDate(item.periodOpu),
      Сумма: item.paymentAmount ?? "",
      "Налоговая ставка":
        additionalData.taxRate?.find((tax) => tax.id === item.taxRateId)
          ?.value ?? "",
      Контрагент:
        additionalData.contractors?.find(
          (contractor) => contractor.id === item.contractorsId,
        )?.name ?? "",
      "За что платим": item.whatPayingFor ?? "",
      Комментарий: item.comment ?? "",
    }));

    try {
      const { createBrandedWorkbookFromJson, writeBrandedWorkbook } =
        await import("@/lib/excelBranding");
      const workbook = createBrandedWorkbookFromJson(
        exportRows,
        "Журнал операций",
        {
          headers: [...TRANSACTION_EXPORT_HEADERS],
          columnWidths: TRANSACTION_EXPORT_COLUMN_WIDTHS,
          props: {
            Title: "Журнал операций",
            Subject: `Журнал операций: ${periodLabel}`,
          },
        },
      );

      await writeBrandedWorkbook(workbook, "transaction-log.xlsx");
      toast.success("Файл Excel подготовлен.");
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message.trim()
          : "Не удалось подготовить Excel.";

      toast.error("Экспорт не выполнен", { description: message });
    }
  };

  const handleAddNew = useCallback(() => undefined, []);

  const handleCreateTransaction = useCallback(
    async (createdFields: Record<string, string | number | null>) => {
      const paymentDate =
        typeof createdFields.paymentDate === "string"
          ? createdFields.paymentDate
          : null;
      const accountId =
        typeof createdFields.accountId === "string"
          ? createdFields.accountId
          : "";
      const ddsDirectoryId =
        typeof createdFields.ddsDirectoryId === "string"
          ? createdFields.ddsDirectoryId
          : "";

      if (!paymentDate || !accountId || !ddsDirectoryId) {
        return;
      }

      try {
        setIsSaving(true);

        const directionsId = await resolveDirectionId(
          typeof createdFields.directionsId === "string"
            ? createdFields.directionsId
            : null,
        );

        const payload = prepareTransactionPayload(
          {
            paymentDate,
            accountId,
            ddsDirectoryId,
            directionsId,
            periodOpu:
              typeof createdFields.periodOpu === "string"
                ? createdFields.periodOpu
                : null,
            paymentAmount: Number(createdFields.paymentAmount ?? 0),
            taxRateId:
              typeof createdFields.taxRateId === "string"
                ? createdFields.taxRateId
                : null,
            contractorsId:
              typeof createdFields.contractorsId === "string"
                ? createdFields.contractorsId
                : null,
            whatPayingFor:
              typeof createdFields.whatPayingFor === "string"
                ? createdFields.whatPayingFor
                : null,
            comment:
              typeof createdFields.comment === "string"
                ? createdFields.comment
                : null,
            isDeleted: false,
          },
          { forceNewId: true },
        );

        await createTransactions([payload]);
        await loadJournalData();
        setIsCreateModalOpen(false);
      } catch (error) {
        console.error("handleCreateTransaction error:", error);
      } finally {
        setIsSaving(false);
      }
    },
    [loadJournalData, resolveDirectionId],
  );

  const handleOpenCreateModal = useCallback(() => {
    if (isBusy) {
      return;
    }

    setIsCreateModalOpen(true);
  }, [isBusy]);

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;

    try {
      setIsSaving(true);
      await deleteTransactions(selectedIds);
      await loadJournalData();
    } catch (error) {
      console.error("handleBulkDelete error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenEditModal = useCallback(
    (id: string) => {
      if (isBusy) {
        return;
      }

      setEditingTransactionId(id);
    },
    [isBusy],
  );

  const handleSaveEditedTransaction = useCallback(
    async (
      id: string,
      editedFields: Record<string, string | number | null>,
    ) => {
      const currentTransaction = data.find((item) => item.id === id);

      if (!currentTransaction) {
        return;
      }

      try {
        setIsSaving(true);

        const nextDirectionValue = Object.prototype.hasOwnProperty.call(
          editedFields,
          "directionsId",
        )
          ? typeof editedFields.directionsId === "string"
            ? editedFields.directionsId
            : null
          : currentTransaction.directionsId;
        const directionsId = nextDirectionValue?.trim().length
          ? nextDirectionValue
          : await resolveDirectionId(nextDirectionValue);

        const payload = prepareTransactionPayload({
          ...currentTransaction,
          ...editedFields,
          directionsId,
          paymentAmount: Number(
            editedFields.paymentAmount ?? currentTransaction.paymentAmount,
          ),
        });

        await updateTransactions([payload]);
        await loadJournalData();
        setEditingTransactionId(null);
      } catch (error) {
        console.error("handleSaveEditedTransaction error:", error);
      } finally {
        setIsSaving(false);
      }
    },
    [data, loadJournalData, resolveDirectionId],
  );

  const handleBulkEditSave = useCallback(
    async (editedFields: Record<string, string | number | null>) => {
      if (!selectedTransactions.length) {
        return;
      }

      try {
        setIsSaving(true);

        const hasExplicitDirectionChange = Object.prototype.hasOwnProperty.call(
          editedFields,
          "directionsId",
        );
        const sharedResolvedDirectionId = hasExplicitDirectionChange
          ? await resolveDirectionId(
              typeof editedFields.directionsId === "string"
                ? editedFields.directionsId
                : null,
            )
          : null;
        const needsFallbackDirection =
          !hasExplicitDirectionChange &&
          selectedTransactions.some((item) => !item.directionsId?.trim());
        const fallbackDirectionId = needsFallbackDirection
          ? await resolveDirectionId(null)
          : null;

        const payload = selectedTransactions.map((item) =>
          prepareTransactionPayload({
            ...item,
            ...editedFields,
            directionsId:
              sharedResolvedDirectionId ??
              (item.directionsId?.trim()
                ? item.directionsId
                : (fallbackDirectionId ?? "")),
            paymentAmount: Number(
              editedFields.paymentAmount ?? item.paymentAmount,
            ),
          }),
        );

        await updateTransactions(payload);
        await loadJournalData();
        setIsBulkEditOpen(false);
      } catch (error) {
        console.error("handleBulkEditSave error:", error);
      } finally {
        setIsSaving(false);
      }
    },
    [loadJournalData, resolveDirectionId, selectedTransactions],
  );

  return (
    <>
      <div className="space-y-2.5 min-[1450px]:space-y-3">
        <ReportHero
          eyebrow={UI.heroEyebrow}
          title={UI.heroTitle}
          description={UI.heroDescription}
          pills={
            <>
              <ReportPill
                icon={<Filter className="h-4 w-4" />}
                label={`${UI.currentView}: ${periodLabel}`}
              />
              <ReportPill
                icon={<Layers className="h-4 w-4" />}
                label={
                  hasActiveFilters
                    ? `${UI.activeFilters}: ${visibleFilterPills.length || 1}`
                    : UI.allPeriod
                }
                accent={hasActiveFilters ? "blue" : "white"}
              />
            </>
          }
        />

        <section className="app-minimalist-hide overflow-hidden rounded-[20px] border border-slate-200/70 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.35)] min-[1450px]:rounded-[24px]">
          <div className="grid gap-2 border-t border-slate-200/70 bg-slate-50/80 p-1.5 md:grid-cols-2 min-[1450px]:grid-cols-4 min-[1450px]:p-2.5">
            <JournalMetricCard
              label={
                journalSource === "onec" ? "Проводок 1С" : UI.filteredOperations
              }
              value={
                journalSource === "onec"
                  ? String(oneCEntriesTotal)
                  : String(filteredData.length)
              }
              description={periodLabel}
              icon={
                journalSource === "onec" ? (
                  <Database className="h-5 w-5" />
                ) : (
                  <Layers className="h-5 w-5" />
                )
              }
              tone="slate"
            />
            <JournalMetricCard
              label={
                journalSource === "onec"
                  ? "Показано на странице"
                  : UI.selectedOperations
              }
              value={
                journalSource === "onec"
                  ? String(oneCEntries.length)
                  : String(selectedCount)
              }
              description={
                journalSource === "onec"
                  ? "Последние загруженные записи"
                  : UI.tableSurface
              }
              icon={<CircleAlert className="h-5 w-5" />}
              tone={
                (journalSource === "onec"
                  ? oneCEntries.length
                  : selectedCount) > 0
                  ? "blue"
                  : "slate"
              }
            />
            <JournalMetricCard
              label={journalSource === "onec" ? "Сумма проводок" : UI.incoming}
              value={
                journalSource === "onec"
                  ? formatCurrency(oneCSummary)
                  : formatCurrency(summary.incoming)
              }
              description={`${UI.filtersPrefix}${periodLabel}`}
              icon={<ArrowUpRight className="h-5 w-5" />}
              tone="emerald"
            />
            <JournalMetricCard
              label={journalSource === "onec" ? "Источник данных" : UI.outgoing}
              value={
                journalSource === "onec"
                  ? "1С"
                  : formatCurrency(summary.outgoing)
              }
              description={
                journalSource === "onec"
                  ? "onec_accounting_entry"
                  : `${UI.filtersPrefix}${periodLabel}`
              }
              icon={
                journalSource === "onec" ? (
                  <Database className="h-5 w-5" />
                ) : (
                  <ArrowDownRight className="h-5 w-5" />
                )
              }
              tone={journalSource === "onec" ? "blue" : "rose"}
            />
          </div>
        </section>

        <Card className="overflow-hidden rounded-[20px] border border-slate-200/70 bg-white/90 shadow-[0_28px_80px_-36px_rgba(15,23,42,0.3)] min-[1450px]:rounded-[24px]">
          <div className="border-b border-slate-200/70 bg-white/80 px-1.5 py-1 md:px-2">
            <Accordion
              type="single"
              collapsible
              defaultValue="filters"
              className="w-full"
            >
              <AccordionItem value="filters" className="border-none">
                <AccordionTrigger className="rounded-xl px-1.5 py-1.5 text-left hover:no-underline min-[1450px]:px-2 min-[1450px]:py-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50">
                      <Filter className="h-3.5 w-3.5 text-blue-600" />
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-slate-900">
                        {UI.filtersTitle}
                      </div>
                      <div className="text-xs text-slate-500">
                        {hasActiveFilters
                          ? `${UI.activeFilters}: ${visibleFilterPills.length || 1}`
                          : periodLabel}
                      </div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-1 pb-2">
                  <div className="rounded-[16px] bg-slate-50/80 p-1.5 min-[1450px]:rounded-[20px] min-[1450px]:p-2.5">
                    <DateRangeFilter
                      onDateRangeChange={(dateFrom, dateTo) =>
                        setDateRange({ dateFrom, dateTo })
                      }
                    />
                    {journalSource === "onec" ? (
                      <div className="mt-3 grid gap-3 md:grid-cols-2">
                        <label className="grid gap-1.5 text-xs font-semibold text-slate-600">
                          Поиск в 1С
                          <Input
                            value={oneCSearchQuery}
                            onChange={(event) =>
                              setOneCSearchQuery(event.target.value)
                            }
                            placeholder="Документ, описание, статус"
                            className="h-10 rounded-xl bg-white text-sm"
                          />
                        </label>
                        <label className="grid gap-1.5 text-xs font-semibold text-slate-600">
                          Счет Дт/Кт
                          <Input
                            value={oneCAccountQuery}
                            onChange={(event) =>
                              setOneCAccountQuery(event.target.value)
                            }
                            placeholder="Например 51 или 62"
                            className="h-10 rounded-xl bg-white text-sm"
                          />
                        </label>
                      </div>
                    ) : (
                      <div className="mt-3">
                        <Filters
                          additionalData={additionalData}
                          onFiltersChange={setFilters}
                        />
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>

          <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.1),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-2 py-2.5 md:px-2.5 min-[1450px]:px-4">
            <div className="mb-2.5 flex flex-col gap-2 min-[1450px]:mb-3 min-[1450px]:flex-row min-[1450px]:items-end min-[1450px]:justify-between min-[1450px]:gap-2.5">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                  <Layers className="h-4 w-4" />
                  {UI.operationsSection}
                </div>
                <div className="inline-flex w-fit rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      journalSource === "transactions" ? "default" : "ghost"
                    }
                    className="h-8 rounded-lg px-3 text-[12px]"
                    onClick={() => setJournalSource("transactions")}
                  >
                    <Layers className="mr-2 h-4 w-4" />
                    Журнал
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={journalSource === "onec" ? "default" : "ghost"}
                    className="h-8 rounded-lg px-3 text-[12px]"
                    onClick={() => setJournalSource("onec")}
                  >
                    <Database className="mr-2 h-4 w-4" />
                    Проводки 1С
                  </Button>
                </div>
                <div>
                  <h3 className="text-[15px] font-semibold text-slate-900 xl:text-base">
                    {UI.actionsTitle}
                  </h3>
                  <p className="mt-1 text-[12px] text-slate-500">
                    {journalSource === "onec"
                      ? "Просмотр загруженных из 1С бухгалтерских проводок."
                      : UI.operationsHint}
                  </p>
                </div>
                {visibleFilterPills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {visibleFilterPills.map((pill) => (
                      <span
                        key={pill}
                        className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-600 shadow-sm"
                      >
                        {pill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex w-full flex-col gap-2 min-[1450px]:w-auto min-[1450px]:items-end">
                {/* Left group */}
                <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap">
                  {journalSource === "onec" ? (
                    <Button
                      variant="outline"
                      className="h-[36px] w-full rounded-xl px-3 text-[12px] font-medium shadow-sm sm:w-auto"
                      onClick={() => void loadOneCEntries()}
                      disabled={isOneCEntriesLoading}
                    >
                      <RefreshCw
                        className={`mr-2 h-4 w-4 ${isOneCEntriesLoading ? "animate-spin" : ""}`}
                      />
                      Обновить проводки
                    </Button>
                  ) : (
                    <>
                      {/* Add entry */}
                      <Button
                        className="h-[36px] w-full rounded-xl px-3 text-[12px] font-medium shadow-sm sm:w-auto"
                        onClick={handleOpenCreateModal}
                        disabled={isBusy}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        {
                          "\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0437\u0430\u043f\u0438\u0441\u044c"
                        }
                      </Button>

                      {/* Bulk edit */}
                      <Button
                        variant="secondary"
                        className="h-[36px] w-full rounded-xl px-3 text-[12px] font-medium shadow-sm sm:w-auto"
                        onClick={() => setIsBulkEditOpen(true)}
                        disabled={
                          !data.some((item) => item.isSelected) || isBusy
                        }
                      >
                        <Layers className="mr-2 h-4 w-4" />
                        {
                          "\u0413\u0440\u0443\u043f\u043f\u043e\u0432\u043e\u0435 \u0440\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435"
                        }
                      </Button>

                      {/* Import/export */}
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="h-[36px] w-full rounded-xl px-3 text-[12px] font-medium shadow-sm sm:w-auto"
                            disabled={isBusy}
                          >
                            <Paperclip className="mr-2 h-4 w-4" />
                            {
                              "\u0418\u043c\u043f\u043e\u0440\u0442 / \u042d\u043a\u0441\u043f\u043e\u0440\u0442"
                            }
                          </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-56 space-y-2 rounded-2xl p-2.5">
                          {/* Import 1C */}
                          <Button
                            variant="outline"
                            className="h-[38px] w-full justify-start gap-3 rounded-xl border-dashed text-[12px]"
                            onClick={handleTxtImportClick}
                            disabled={isBusy}
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100">
                              <FileText className="h-4 w-4 text-blue-600" />
                            </div>

                            <div className="flex flex-col items-start text-left">
                              <span className="text-[12px] font-semibold">
                                {
                                  "\u0418\u043c\u043f\u043e\u0440\u0442 \u0432\u044b\u043f\u0438\u0441\u043a\u0438 1\u0421"
                                }
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {
                                  "TXT \u0444\u0430\u0439\u043b \u0431\u0430\u043d\u043a\u043e\u0432\u0441\u043a\u043e\u0439 \u0432\u044b\u043f\u0438\u0441\u043a\u0438"
                                }
                              </span>
                            </div>
                          </Button>

                          {/* Import Excel */}
                          <Button
                            variant="outline"
                            className="h-[36px] w-full justify-start gap-3 rounded-xl text-[12px]"
                            onClick={handleImportClick}
                            disabled={isBusy}
                          >
                            <FileSpreadsheet className="h-4 w-4 text-green-600" />
                            {"\u0418\u043c\u043f\u043e\u0440\u0442 Excel"}
                          </Button>

                          {/* Export Excel */}
                          <Button
                            variant="outline"
                            className="h-[36px] w-full justify-start gap-3 rounded-xl text-[12px]"
                            onClick={exportToExcel}
                            disabled={!filteredData.length}
                          >
                            <FileSpreadsheet className="h-4 w-4" />
                            {"\u042d\u043a\u0441\u043f\u043e\u0440\u0442 Excel"}
                          </Button>
                        </PopoverContent>
                      </Popover>
                    </>
                  )}
                </div>

                {/* Right group */}
                <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap min-[1450px]:justify-end">
                  {/* Delete */}
                  {journalSource === "transactions" && selectedCount > 0 && (
                    <Button
                      variant="destructive"
                      className="h-[36px] w-full rounded-xl px-3 text-[12px] font-medium shadow-sm sm:w-auto"
                      onClick={handleBulkDelete}
                      disabled={isBusy}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      {"\u0423\u0434\u0430\u043b\u0438\u0442\u044c"} (
                      {selectedCount})
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-50 to-white p-1 md:p-1.5 min-[1450px]:p-2.5">
            <div className="rounded-[18px] border border-slate-200/80 bg-white/85 p-0.5 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.3)] min-[1450px]:rounded-[22px] min-[1450px]:p-1">
              {journalSource === "onec" ? (
                <OneCEntriesJournalTable
                  entries={oneCEntries}
                  total={oneCEntriesTotal}
                  isLoading={isOneCEntriesLoading}
                  isLoadingMore={isOneCEntriesLoadingMore}
                  hasMore={hasMoreOneCEntries}
                  onRefresh={loadOneCEntries}
                  onLoadMore={loadMoreOneCEntries}
                />
              ) : (
                <TransactionLogTable
                  data={filteredData}
                  additionalData={additionalData}
                  isLoading={isLoading}
                  activeRecordId={editingTransactionId}
                  onOpenRecord={handleOpenEditModal}
                  isAddingNew={false}
                  onAddNew={handleAddNew}
                  onCancelAdd={() => undefined}
                  onSelectionChange={(id, selected) =>
                    setData((prev) =>
                      prev.map((item) =>
                        item.id === id
                          ? { ...item, isSelected: selected }
                          : item,
                      ),
                    )
                  }
                />
              )}
            </div>
          </div>
        </Card>
      </div>

      {isBulkEditOpen ? (
        <BulkEditModal
          isOpen={isBulkEditOpen}
          onClose={() => setIsBulkEditOpen(false)}
          onSave={handleBulkEditSave}
          additionalData={additionalData}
          isSaving={isSaving}
        />
      ) : null}
      {isCreateModalOpen ? (
        <TransactionEditModal
          isOpen={isCreateModalOpen}
          mode="create"
          transaction={null}
          additionalData={additionalData}
          isSaving={isSaving}
          onClose={() => setIsCreateModalOpen(false)}
          onCreate={handleCreateTransaction}
        />
      ) : null}
      {editingTransaction ? (
        <TransactionEditModal
          key={editingTransaction.id}
          isOpen={Boolean(editingTransaction)}
          transaction={editingTransaction}
          additionalData={additionalData}
          isSaving={isSaving}
          onClose={() => setEditingTransactionId(null)}
          onSave={handleSaveEditedTransaction}
        />
      ) : null}
      {/* Hidden file inputs for imports */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
      <input
        ref={txtFileInputRef}
        type="file"
        accept=".txt,text/plain"
        onChange={handleTxtFileChange}
        style={{ display: "none" }}
      />
    </>
  );
}

function OneCEntriesJournalTable({
  entries,
  total,
  isLoading,
  isLoadingMore,
  hasMore,
  onRefresh,
  onLoadMore,
}: {
  entries: OneCEntryRow[];
  total: number;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  onRefresh: () => void | Promise<void>;
  onLoadMore: () => void | Promise<void>;
}) {
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const desktopTableContainerRef = useRef<HTMLDivElement | null>(null);
  const desktopScrollRef = useRef<HTMLDivElement | null>(null);
  const desktopHeaderRowRef = useRef<HTMLTableRowElement | null>(null);
  const desktopHeaderCellRefs = useRef<
    Array<HTMLTableCellElement | null>
  >([]);
  const [desktopHeaderColumnMetrics, setDesktopHeaderColumnMetrics] = useState<
    Array<{ left: number; width: number }>
  >([]);
  const floatingHeaderLayout = useFloatingTableHeader({
    active: !isLoading && entries.length > 0,
    containerRef: desktopTableContainerRef,
    headerRef: desktopHeaderRowRef,
    scrollContainerRef: desktopScrollRef,
    stickToScrollContainerTop: false,
    top: getJournalFloatingHeaderTop,
  });

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    document.body.dataset.journalTableHeaderDocked =
      floatingHeaderLayout.isVisible ? "true" : "false";
    if (floatingHeaderLayout.isVisible) {
      document.body.style.setProperty(
        "--journal-table-floating-header-height",
        `${Math.max(
          floatingHeaderLayout.height,
          ONE_C_JOURNAL_HEADER_HEIGHT,
        )}px`,
      );
    } else {
      document.body.style.removeProperty(
        "--journal-table-floating-header-height",
      );
    }
    document.dispatchEvent(new Event(JOURNAL_TABLE_HEADER_DOCK_EVENT));
  }, [floatingHeaderLayout.height, floatingHeaderLayout.isVisible]);

  useEffect(() => {
    return () => {
      if (typeof document === "undefined") {
        return;
      }

      delete document.body.dataset.journalTableHeaderDocked;
      document.body.style.removeProperty(
        "--journal-table-floating-header-height",
      );
      document.dispatchEvent(new Event(JOURNAL_TABLE_HEADER_DOCK_EVENT));
    };
  }, []);

  const isFloatingHeaderDockedToAppHeader =
    floatingHeaderLayout.isVisible &&
    typeof document !== "undefined" &&
    document.querySelector<HTMLElement>("body header")?.dataset
      .appHeaderCompact === "true";

  useEffect(() => {
    if (!hasMore || isLoading || isLoadingMore) {
      return;
    }

    const element = loadMoreRef.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          void onLoadMore();
        }
      },
      {
        rootMargin: "360px 0px",
        threshold: 0.01,
      },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [hasMore, isLoading, isLoadingMore, onLoadMore]);

  useEffect(() => {
    const updateColumnMetrics = () => {
      let left = 0;
      const nextMetrics = ONE_C_JOURNAL_HEADERS.map((_, index) => {
        const element = desktopHeaderCellRefs.current[index];
        const width = Math.round(
          element?.getBoundingClientRect().width ?? 0,
        );
        const metric = { left, width };

        left += width;

        return metric;
      });

      setDesktopHeaderColumnMetrics((current) => {
        const hasChanges =
          current.length !== nextMetrics.length ||
          nextMetrics.some(
            (metric, index) =>
              current[index]?.left !== metric.left ||
              current[index]?.width !== metric.width,
          );

        return hasChanges ? nextMetrics : current;
      });
    };

    updateColumnMetrics();

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updateColumnMetrics);

    desktopHeaderCellRefs.current.forEach((element) => {
      if (element) {
        resizeObserver?.observe(element);
      }
    });

    window.addEventListener("resize", updateColumnMetrics);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateColumnMetrics);
    };
  }, [entries.length]);

  if (isLoading) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-[18px] bg-white">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Загружаем проводки 1С
        </div>
      </div>
    );
  }

  if (!entries.length) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[18px] bg-white px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Database className="h-6 w-6" />
        </div>
        <div className="mt-4 text-base font-semibold text-slate-900">
          Проводок 1С пока нет
        </div>
        <div className="mt-1 max-w-md text-sm text-slate-500">
          Запусти синхронизацию 1С или измени фильтр периода.
        </div>
        <Button
          type="button"
          variant="outline"
          className="mt-4 rounded-xl"
          onClick={() => void onRefresh()}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Обновить
        </Button>
      </div>
    );
  }

  const desktopFloatingHeaderWidth = desktopHeaderColumnMetrics.reduce(
    (totalWidth, metric) => totalWidth + metric.width,
    0,
  );
  const desktopFloatingHeaderHeight = Math.max(
    floatingHeaderLayout.height,
    ONE_C_JOURNAL_HEADER_HEIGHT,
  );
  const desktopFloatingHeader =
    floatingHeaderLayout.isVisible &&
    desktopHeaderColumnMetrics.length === ONE_C_JOURNAL_HEADERS.length &&
    typeof document !== "undefined"
      ? createPortal(
          <div
            className={`fixed z-40 hidden overflow-hidden bg-white/95 backdrop-blur transition-[border-radius,box-shadow,top,left,width] duration-200 ease-out min-[1450px]:block ${
              isFloatingHeaderDockedToAppHeader
                ? "rounded-l-[18px] rounded-r-none border-y border-l border-slate-200/90 shadow-[0_10px_24px_-24px_rgba(15,23,42,0.35)]"
                : "border-b border-slate-200/90 shadow-[0_10px_24px_-24px_rgba(15,23,42,0.35)]"
            }`}
            style={{
              left: `${floatingHeaderLayout.left}px`,
              top: `${floatingHeaderLayout.top}px`,
              width: `${floatingHeaderLayout.width}px`,
              height: `${desktopFloatingHeaderHeight}px`,
            }}
          >
            <div
              className="relative h-full"
              style={{
                width: `${Math.max(
                  desktopFloatingHeaderWidth,
                  floatingHeaderLayout.scrollWidth,
                )}px`,
              }}
            >
              {ONE_C_JOURNAL_HEADERS.map((header, index) => {
                const metric = desktopHeaderColumnMetrics[index];

                if (!metric || metric.width <= 0) {
                  return null;
                }

                return (
                  <div
                    key={header.label}
                    className={`absolute top-0 flex h-full items-center bg-white/95 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 backdrop-blur ${header.className}`}
                    style={{
                      left: `${metric.left - floatingHeaderLayout.scrollLeft}px`,
                      width: `${metric.width}px`,
                    }}
                  >
                    <span className="min-w-0 truncate">{header.label}</span>
                  </div>
                );
              })}
              {isFloatingHeaderDockedToAppHeader ? (
                <div className="pointer-events-none absolute right-0 top-0 z-30 h-full w-[80px] bg-white/95" />
              ) : null}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="space-y-3">
      <div className="space-y-3 min-[1450px]:hidden">
        {entries.map((entry) => {
          const status = getOneCStatusLabel(entry);

          return (
            <section
              key={entry.id}
              className="rounded-[20px] border border-slate-200/80 bg-white p-3.5 shadow-[0_18px_45px_-34px_rgba(15,23,42,0.35)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    {formatOneCDate(entry.entry_date)}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    {getOneCDocumentLabel(entry)}
                  </div>
                </div>
                <div className="text-right text-base font-semibold text-slate-900">
                  {formatCurrency(Number(entry.amount ?? 0))}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <OneCMobileField
                  label="Дт"
                  value={entry.debit_account_code}
                  mono
                />
                <OneCMobileField
                  label="Кт"
                  value={entry.credit_account_code}
                  mono
                />
                <OneCMobileField label="Статус" value={status} />
                <OneCMobileField
                  label="Валюта"
                  value={entry.currency?.trim() || "RUB"}
                />
                <OneCMobileField
                  label="Кому платим"
                  value={entry.counterparty_name?.trim() || "—"}
                />
              </div>

              <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
                {entry.error_message?.trim() ||
                  entry.description?.trim() ||
                  "—"}
              </div>
            </section>
          );
        })}
      </div>

      <div ref={desktopTableContainerRef} className="hidden min-[1450px]:block">
        {desktopFloatingHeader}
        <div
          ref={desktopScrollRef}
          className="overflow-x-auto rounded-[18px] bg-white"
        >
        <table className="w-full min-w-[1180px] border-separate text-left text-sm [border-spacing:0_8px]">
          <thead>
            <tr
              ref={desktopHeaderRowRef}
              className="h-11 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500"
            >
              {ONE_C_JOURNAL_HEADERS.map((header, index) => (
                <th
                  key={header.label}
                  ref={(element) => {
                    desktopHeaderCellRefs.current[index] = element;
                  }}
                  className={header.className}
                >
                  {header.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const status = getOneCStatusLabel(entry);
              const hasError = Boolean(entry.error_message?.trim());

              return (
                <tr key={entry.id} className="group">
                  <td className="rounded-l-[14px] border-y border-l border-slate-200 bg-white px-3 py-3 text-slate-700 shadow-[0_10px_26px_-24px_rgba(15,23,42,0.3)]">
                    {formatOneCDate(entry.entry_date)}
                  </td>
                  <td className="border-y border-slate-200 bg-white px-3 py-3 font-medium text-slate-900">
                    {getOneCDocumentLabel(entry)}
                  </td>
                  <td className="border-y border-slate-200 bg-white px-3 py-3 font-mono text-slate-900">
                    {entry.debit_account_code || "—"}
                  </td>
                  <td className="border-y border-slate-200 bg-white px-3 py-3 font-mono text-slate-900">
                    {entry.credit_account_code || "—"}
                  </td>
                  <td className="border-y border-slate-200 bg-white px-3 py-3 text-right font-semibold text-slate-900">
                    {formatCurrency(Number(entry.amount ?? 0))}
                  </td>
                  <td className="max-w-[240px] border-y border-slate-200 bg-white px-3 py-3 text-slate-700">
                    <div className="truncate">
                      {entry.counterparty_name?.trim() || "—"}
                    </div>
                  </td>
                  <td className="max-w-[360px] border-y border-slate-200 bg-white px-3 py-3 text-slate-600">
                    <div className="truncate">
                      {entry.error_message?.trim() ||
                        entry.description?.trim() ||
                        "—"}
                    </div>
                  </td>
                  <td className="rounded-r-[14px] border-y border-r border-slate-200 bg-white px-3 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-1 text-[11px] font-semibold ${
                        hasError
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>

      <div ref={loadMoreRef} className="min-h-1" />

      {total > 0 ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Показано {entries.length} из {total}
            {hasMore ? ". Прокрути ниже, чтобы загрузить еще." : "."}
          </span>

          {hasMore ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-xl text-xs"
              disabled={isLoadingMore}
              onClick={() => void onLoadMore()}
            >
              {isLoadingMore ? (
                <RefreshCw className="mr-2 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Database className="mr-2 h-3.5 w-3.5" />
              )}
              {isLoadingMore ? "Загружаем" : "Загрузить еще"}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const ONE_C_JOURNAL_HEADERS = [
  { label: "Дата", className: "px-3 py-1" },
  { label: "Документ", className: "px-3 py-1" },
  { label: "Дт", className: "px-3 py-1" },
  { label: "Кт", className: "px-3 py-1" },
  { label: "Сумма", className: "px-3 py-1 text-right" },
  { label: "Кому платим", className: "px-3 py-1" },
  { label: "Описание", className: "px-3 py-1" },
  { label: "Статус", className: "px-3 py-1" },
] as const;

function OneCMobileField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
        {label}
      </div>
      <div
        className={`mt-1 break-words text-sm font-semibold text-slate-900 ${
          mono ? "font-mono" : ""
        }`}
      >
        {value?.trim() || "—"}
      </div>
    </div>
  );
}

function JournalMetricCard({
  label,
  value,
  description,
  icon,
  tone,
}: {
  label: string;
  value: string;
  description: string;
  icon: React.ReactNode;
  tone: "slate" | "blue" | "emerald" | "rose";
}) {
  const palette = {
    slate: {
      wrap: "border-slate-200 bg-white text-slate-900",
      icon: "bg-slate-100 text-slate-700",
      label: "text-slate-500",
    },
    blue: {
      wrap: "border-blue-200 bg-blue-50/80 text-blue-950",
      icon: "bg-blue-100 text-blue-700",
      label: "text-blue-700",
    },
    emerald: {
      wrap: "border-emerald-200 bg-emerald-50/80 text-emerald-950",
      icon: "bg-emerald-100 text-emerald-700",
      label: "text-emerald-700",
    },
    rose: {
      wrap: "border-rose-200 bg-rose-50/80 text-rose-950",
      icon: "bg-rose-100 text-rose-700",
      label: "text-rose-700",
    },
  }[tone];

  return (
    <div
      className={`rounded-[15px] border p-2.5 shadow-[0_18px_40px_-30px_rgba(15,23,42,0.3)] xl:rounded-[18px] xl:p-3.5 min-[1450px]:rounded-[16px] min-[1450px]:p-3 ${palette.wrap}`}
    >
      <div className="flex items-start justify-between gap-3 min-[1450px]:gap-4">
        <div>
          <div
            className={`text-[10px] font-medium xl:text-[11px] ${palette.label}`}
          >
            {label}
          </div>
          <div className="mt-1 text-[0.95rem] font-semibold tracking-tight xl:text-lg min-[1450px]:text-base">
            {value}
          </div>
          <div className="mt-1 text-[10px] text-slate-500">{description}</div>
        </div>

        <div
          className={`flex h-7 w-7 items-center justify-center rounded-xl xl:h-9 xl:w-9 min-[1450px]:h-8 min-[1450px]:w-8 ${palette.icon}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
