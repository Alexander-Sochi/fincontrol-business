"use client";

import TransactionLogTable from "@/components/Tables/TransactionLog/TransactionLogTable";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  type BankSyncResult,
  updateTransactions,
} from "@/lib/transaction";
import { getDdsDirectoryDisplayName } from "@/lib/ddsDirectorySystem";
import { Card } from "@/components/ui/card";
import Filters from "../TransactionLog/Filters/Filters";
import type { TransactionFiltersUI } from "../TransactionLog/Filters/Filters";
import { Button } from "@/components/ui/button";
import BulkEditModal from "@/components/Modals/TransactionLog/BulkEditModal";
import TransactionEditModal from "@/components/Modals/TransactionLog/TransactionEditModal";
import { toast } from "sonner";
import DateRangeFilter from "@/components/DateRange/DateRangeFilter";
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
// import {
//   Paperclip,
//   FileSpreadsheet,
//   FileText,

// } from "lucide-react";
import {
  Plus,
  FileSpreadsheet,
  FileText,
  Trash2,
  Layers,
  Paperclip,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Filter,
  XCircle,
} from "lucide-react";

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
  const [bankSync, setBankSync] = useState<BankSyncResult | null>(null);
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
  const selectedIds = data.filter((d) => d.isSelected).map((d) => d.id);
  const selectedCount = selectedIds.length;
  const selectedTransactions = data.filter(
    (item) => item.isSelected && !item.isDeleted,
  );
  const isBusy = isLoading || isSaving;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const txtFileInputRef = useRef<HTMLInputElement>(null);

  const loadJournalData = useCallback(async () => {
    try {
      setLoading(true);

      let resultData: TransactionLogData[] = [];
      let nextBankSync: BankSyncResult | null = null;

      if (dateRange.dateFrom && dateRange.dateTo) {
        const result = await fetchTransactionDataWithDate(
          dateRange.dateFrom,
          dateRange.dateTo,
        );
        resultData = result.transactions;
        nextBankSync = result.bankSync;
      } else {
        resultData = await fetchTransactionData();
      }

      setData(mapTransactionRows(resultData));
      setBankSync(nextBankSync);
      setAdditionalData(await fetchAdditionalDataTransactions());
    } catch (error) {
      console.error("TransactionLog fetchData error:", error);
    } finally {
      setLoading(false);
    }
  }, [dateRange.dateFrom, dateRange.dateTo]);

  useEffect(() => {
    void loadJournalData();
  }, [loadJournalData]);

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

  const hasActiveFilters =
    activeFilterPills.length > 0 ||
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
        <section className="overflow-hidden rounded-[20px] border border-slate-200/70 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.35)] min-[1450px]:rounded-[24px]">
          <div className="app-hero-surface relative overflow-hidden px-3.5 py-3.5 md:px-4 md:py-4 min-[1366px]:px-[18px] min-[1366px]:py-[18px] min-[1450px]:px-5 min-[1450px]:py-5">
            <div className="relative flex flex-col gap-2.5 min-[1450px]:flex-row min-[1450px]:items-end min-[1450px]:justify-between min-[1450px]:gap-3">
              <div className="max-w-3xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-900/10 px-2 py-1 text-[10px] font-medium text-white/95 backdrop-blur">
                  <Layers className="h-4 w-4" />
                  {UI.heroEyebrow}
                </div>

                <h2 className="text-[1.05rem] font-semibold tracking-tight text-white md:text-[1.2rem] min-[1366px]:text-[1.45rem] min-[1450px]:text-[1.75rem]">
                  {UI.heroTitle}
                </h2>

                <p className="mt-1.5 max-w-2xl text-[11px] leading-5 text-blue-100/90 min-[1450px]:mt-2 min-[1450px]:text-[13px]">
                  {UI.heroDescription}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <JournalPill
                  icon={<Filter className="h-4 w-4" />}
                  label={`${UI.currentView}: ${periodLabel}`}
                />
                <JournalPill
                  icon={<Layers className="h-4 w-4" />}
                  label={
                    hasActiveFilters
                      ? `${UI.activeFilters}: ${activeFilterPills.length || 1}`
                      : UI.allPeriod
                  }
                  accent={hasActiveFilters ? "blue" : "white"}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-2 border-t border-slate-200/70 bg-slate-50/80 p-1.5 md:grid-cols-2 min-[1450px]:grid-cols-4 min-[1450px]:p-2.5">
            <JournalMetricCard
              label={UI.filteredOperations}
              value={String(filteredData.length)}
              description={periodLabel}
              icon={<Layers className="h-5 w-5" />}
              tone="slate"
            />
            <JournalMetricCard
              label={UI.selectedOperations}
              value={String(selectedCount)}
              description={UI.tableSurface}
              icon={<CircleAlert className="h-5 w-5" />}
              tone={selectedCount > 0 ? "blue" : "slate"}
            />
            <JournalMetricCard
              label={UI.incoming}
              value={formatCurrency(summary.incoming)}
              description={`${UI.filtersPrefix}${periodLabel}`}
              icon={<ArrowUpRight className="h-5 w-5" />}
              tone="emerald"
            />
            <JournalMetricCard
              label={UI.outgoing}
              value={formatCurrency(summary.outgoing)}
              description={`${UI.filtersPrefix}${periodLabel}`}
              icon={<ArrowDownRight className="h-5 w-5" />}
              tone="rose"
            />
          </div>

          <BankSyncProvidersPanel bankSync={bankSync} />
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
                          ? `${UI.activeFilters}: ${activeFilterPills.length || 1}`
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
                    <div className="mt-3">
                      <Filters
                        additionalData={additionalData}
                        onFiltersChange={setFilters}
                      />
                    </div>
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
                <div>
                  <h3 className="text-[15px] font-semibold text-slate-900 xl:text-base">
                    {UI.actionsTitle}
                  </h3>
                  <p className="mt-1 text-[12px] text-slate-500">
                    {UI.operationsHint}
                  </p>
                </div>
                {activeFilterPills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {activeFilterPills.map((pill) => (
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
                    disabled={!data.some((item) => item.isSelected) || isBusy}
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
                </div>

                {/* Right group */}
                <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap min-[1450px]:justify-end">
                  {/* Delete */}
                  {selectedCount > 0 && (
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
                      item.id === id ? { ...item, isSelected: selected } : item,
                    ),
                  )
                }
              />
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

function BankSyncProvidersPanel({
  bankSync,
}: {
  bankSync: BankSyncResult | null;
}) {
  const providers = bankSync?.providers ?? [];

  if (!providers.length) {
    return null;
  }

  return (
    <div className="border-t border-slate-200/70 bg-white/85 px-2 py-2.5 md:px-2.5 min-[1450px]:px-4">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        <ShieldCheckSmall />
        Синхронизация банков
      </div>

      <div className="grid gap-2 md:grid-cols-3">
        {providers.map((provider) => {
          const isSuccess = provider.success;
          const operationsLabel =
            provider.operationsLoaded === null
              ? "Операции: —"
              : `Операции: ${provider.operationsLoaded}`;

          return (
            <div
              key={`${provider.provider ?? provider.providerName}-${provider.providerName}`}
              className={`rounded-[14px] border px-3 py-2.5 text-sm shadow-[0_18px_40px_-34px_rgba(15,23,42,0.32)] ${
                isSuccess
                  ? "border-emerald-200 bg-emerald-50/80 text-emerald-950"
                  : "border-rose-200 bg-rose-50/80 text-rose-950"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold">{provider.providerName}</div>
                  <div className="mt-1 text-xs opacity-80">
                    {isSuccess ? "Выписки обновлены" : "Не удалось обновить"}
                  </div>
                </div>
                {isSuccess ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
              </div>

              <div className="mt-2 text-xs font-medium">{operationsLabel}</div>
              {!isSuccess ? (
                <div className="mt-1 text-xs leading-5 text-rose-700">
                  {provider.error ?? "Причина не указана"}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ShieldCheckSmall() {
  return <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />;
}

function JournalPill({
  icon,
  label,
  accent = "white",
}: {
  icon: React.ReactNode;
  label: string;
  accent?: "white" | "blue" | "amber";
}) {
  const tone = {
    white: "border-white/20 bg-slate-900/10 text-white backdrop-blur",
    blue: "border-blue-200/80 bg-blue-100 text-blue-900",
    amber: "border-amber-200/80 bg-amber-100 text-amber-900",
  }[accent];

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-1.5 py-0.5 text-[10px] font-medium xl:px-2.5 xl:text-[10px] min-[1450px]:px-2 min-[1450px]:py-1 ${tone}`}
    >
      {icon}
      <span>{label}</span>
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
