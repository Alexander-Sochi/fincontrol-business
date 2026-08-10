"use client";
import EmptyState from "@/components/EmptyState/EmptyState";
import { Checkbox } from "@/components/ui/checkbox";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Column } from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  ColumnDef,
  Row,
  SortingState,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Loader from "@/components/LoaderForTables/Loader";
import { Button } from "@/components/ui/button";
import {
  Check,
  X,
  ArrowUpDown,
  CircleAlert,
  ChevronDown,
  Pin,
} from "lucide-react";
import { getDirectionDisplayName } from "@/lib/transaction";
import {
  getDdsDirectoryDisplayName,
  isUnallocatedDdsItem,
} from "@/lib/ddsDirectorySystem";
import { formatCurrency } from "@/lib/utils";
import {
  TransactionLogDataModifyState,
  AdditionalDataTransaction,
} from "@/types/types";
import TransactionLogMobileCards from "@/components/Tables/TransactionLog/TransactionLogMobileCards";
import {
  TransactionLogFormSelect,
  TransactionLogFormDate,
  TransactionLogFormField,
  FieldNames,
} from "@/components/Forms/TransactionLog/TransactionLogForms";
import { useFloatingTableHeader } from "@/hooks/useFloatingTableHeader";
import { useStore } from "@/store/store";

interface TransactionLogProps {
  data: TransactionLogDataModifyState[];
  additionalData: Partial<AdditionalDataTransaction>;
  isLoading: boolean;
  activeRecordId: string | null;
  onOpenRecord: (id: string) => void;
  isAddingNew: boolean;
  onAddNew: (data: Partial<TransactionLogDataModifyState>) => void;
  onCancelAdd: () => void;
  onSelectionChange: (id: string, selected: boolean) => void;
}

const TRANSACTION_LOG_CHUNK_SIZE = 100;
const PINNED_COLUMNS_STORAGE_KEY_PREFIX = "transaction-log-pinned-columns-v1";
const PIN_COLUMN_LABEL =
  "\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0441\u0442\u043e\u043b\u0431\u0435\u0446";
const UNPIN_COLUMN_LABEL =
  "\u041e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0441\u0442\u043e\u043b\u0431\u0435\u0446";
const JOURNAL_TABLE_HEADER_DOCK_EVENT = "journalTableHeaderDockedChange";
const TRANSACTION_LOG_HEADER_HEIGHT = 44;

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

const TRANSACTION_LOG_DATA_COLUMN_IDS = [
  "paymentDate",
  "accountId",
  "ddsDirectoryId",
  "directionsId",
  "periodOpu",
  "paymentAmount",
  "taxRateId",
  "contractorsId",
  "whatPayingFor",
  "comment",
] as const;

const TRANSACTION_LOG_PINNABLE_COLUMN_IDS = new Set<string>(
  TRANSACTION_LOG_DATA_COLUMN_IDS,
);

const TRANSACTION_LOG_DESKTOP_COLUMN_WIDTHS: Record<
  string,
  { default: number; wide: number }
> = {
  isSelected: { default: 44, wide: 56 },
  paymentDate: { default: 96, wide: 122 },
  accountId: { default: 130, wide: 160 },
  ddsDirectoryId: { default: 165, wide: 210 },
  directionsId: { default: 125, wide: 150 },
  periodOpu: { default: 96, wide: 122 },
  paymentAmount: { default: 104, wide: 116 },
  taxRateId: { default: 108, wide: 132 },
  contractorsId: { default: 150, wide: 190 },
  whatPayingFor: { default: 170, wide: 210 },
  comment: { default: 170, wide: 210 },
};

const getStoredPinnedColumns = (storageKey: string) => {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const rawValue = window.localStorage.getItem(storageKey);

    if (!rawValue) {
      return [];
    }

    const parsedValue = JSON.parse(rawValue);

    if (!Array.isArray(parsedValue)) {
      return [];
    }

    return parsedValue.filter(
      (columnId): columnId is string =>
        typeof columnId === "string" &&
        TRANSACTION_LOG_PINNABLE_COLUMN_IDS.has(columnId),
    );
  } catch {
    return [];
  }
};

export default function TransactionLogTable({
  data,
  additionalData,
  isLoading,
  activeRecordId,
  onOpenRecord,
  isAddingNew,
  onAddNew,
  onCancelAdd,
  onSelectionChange,
}: TransactionLogProps) {
  // --- STATE ---
  const [sorting, setSorting] = useState<SortingState>([]); // Стейт сортировки

  const [visibleRowsLimit, setVisibleRowsLimit] = useState(
    TRANSACTION_LOG_CHUNK_SIZE,
  );
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const desktopTableContainerRef = useRef<HTMLDivElement | null>(null);
  const desktopHeaderRowRef = useRef<HTMLTableRowElement | null>(null);
  const headerCellRefs = useRef<Record<string, HTMLTableCellElement | null>>(
    {},
  );
  const profileData = useStore((state) => state.profileData);
  const pinnedColumnsStorageKey = useMemo(() => {
    const userScope =
      profileData?.Email || profileData?.CompanyId || "anonymous";

    return `${PINNED_COLUMNS_STORAGE_KEY_PREFIX}:${userScope}`;
  }, [profileData?.CompanyId, profileData?.Email]);
  const [hydratedPinnedColumnsStorageKey, setHydratedPinnedColumnsStorageKey] =
    useState<string | null>(null);
  const [pinnedColumnIds, setPinnedColumnIds] = useState<string[]>([]);
  const [measuredColumnWidths, setMeasuredColumnWidths] = useState<
    Record<string, number>
  >({});
  const [isWideDesktop, setIsWideDesktop] = useState(false);

  const [addedData, setAddedData] = useState<
    Partial<TransactionLogDataModifyState>
  >({
    paymentDate: new Date().toISOString(),
    periodOpu: new Date().toISOString(),
    paymentAmount: 0,
    whatPayingFor: "",
    comment: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, boolean>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [ignorePeriodOpu, setIgnorePeriodOpu] = useState(true);
  const noDataMessage = "Данные отсутствуют";

  const columnsHeaders = [
    "Выбор",
    "Дата платежа ДДС",
    "Наименование счета",
    "Статья",
    "Направление",
    "Период ОПиУ",
    "Сумма",
    "Налоговая ставка",
    "Кому платим",
    "За что платим",
    "Комментарий",
  ];
  const fieldLabels: Record<FieldNames, string> = {
    paymentDate: columnsHeaders[1],
    accountId: columnsHeaders[2],
    ddsDirectoryId: columnsHeaders[3],
    directionsId: columnsHeaders[4],
    periodOpu: columnsHeaders[5],
    paymentAmount: columnsHeaders[6],
    taxRateId: columnsHeaders[7],
    contractorsId: columnsHeaders[8],
    whatPayingFor: columnsHeaders[9],
    comment: columnsHeaders[10],
  };
  const editingId = activeRecordId;
  const editingField: FieldNames | null = null;
  const editingIgnorePeriodOpu: Record<string, boolean> = {};
  const onAcceptChange = (
    _id: string,
    _key: string,
    _value: string | number | null,
  ) => {
    void _id;
    void _key;
    void _value;
  };
  const onCancelChange = () => {};
  const setEditingIgnorePeriodOpu = (
    _updater:
      | Record<string, boolean>
      | ((prev: Record<string, boolean>) => Record<string, boolean>),
  ) => {
    void _updater;
  };
  const shouldIgnoreRecordOpen = (target: EventTarget | null) => {
    if (!(target instanceof Element)) {
      return false;
    }

    return Boolean(
      target.closest(
        'button, input, textarea, label, a, [role="checkbox"], [role="combobox"], [role="listbox"], [role="option"]',
      ),
    );
  };

  useEffect(() => {
    setPinnedColumnIds(getStoredPinnedColumns(pinnedColumnsStorageKey));
    setHydratedPinnedColumnsStorageKey(pinnedColumnsStorageKey);
  }, [pinnedColumnsStorageKey]);

  useEffect(() => {
    if (hydratedPinnedColumnsStorageKey !== pinnedColumnsStorageKey) {
      return;
    }

    try {
      window.localStorage.setItem(
        pinnedColumnsStorageKey,
        JSON.stringify(pinnedColumnIds),
      );
    } catch {
      // localStorage can be unavailable in private browsing or restricted embeds.
    }
  }, [
    hydratedPinnedColumnsStorageKey,
    pinnedColumnIds,
    pinnedColumnsStorageKey,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia("(min-width: 1680px)");
    const syncDesktopWidth = () => setIsWideDesktop(mediaQuery.matches);

    syncDesktopWidth();
    mediaQuery.addEventListener("change", syncDesktopWidth);

    return () => {
      mediaQuery.removeEventListener("change", syncDesktopWidth);
    };
  }, []);

  // --- HELPER FUNCTIONS ---

  const findAccountInfo = (accountId: string) => {
    return (
      additionalData.accounts?.find((account) => account.id === accountId)
        ?.name ?? noDataMessage
    );
  };

  const findDDSDirectoryInfo = (ddsDirectoryId: string) => {
    const item = additionalData.ddsDirectory?.find(
      (item) => item.id === ddsDirectoryId,
    );

    return item ? getDdsDirectoryDisplayName(item) : noDataMessage;
  };

  const findDDSDirectoryItem = (ddsDirectoryId: string) =>
    additionalData.ddsDirectory?.find((item) => item.id === ddsDirectoryId);

  const isUnallocatedDdsDirectory = (ddsDirectoryId: string) =>
    isUnallocatedDdsItem(findDDSDirectoryItem(ddsDirectoryId));

  const renderPaymentAmountValue = (
    paymentAmount: number,
    ddsDirectoryId: string,
  ) => {
    const paymentType = findDDSDirectoryItem(ddsDirectoryId)?.typeOfPayment;
    const formattedAmount = formatCurrency(Math.abs(paymentAmount));

    if (paymentType === "Outcoming") {
      return (
        <span className="font-semibold text-rose-600">-{formattedAmount}</span>
      );
    }

    if (paymentType === "Incoming") {
      return (
        <span className="font-semibold text-emerald-600">
          +{formattedAmount}
        </span>
      );
    }

    return formatCurrency(paymentAmount);
  };

  const renderDDSDirectoryValue = (ddsDirectoryId: string) => {
    const item = findDDSDirectoryItem(ddsDirectoryId);
    const label = item ? getDdsDirectoryDisplayName(item) : noDataMessage;

    if (!isUnallocatedDdsItem(item)) {
      return label;
    }

    return (
      <div className="flex min-w-0 flex-col gap-1">
        <span className="break-words font-semibold text-amber-900">
          {label}
        </span>
        <span className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
          <CircleAlert className="h-3 w-3" />
          Требует разнесения
        </span>
      </div>
    );
  };

  const findDirectionInfo = (directionsId: string | null | undefined) =>
    getDirectionDisplayName(additionalData.directions, directionsId);

  const findTaxRateInfo = (taxRateId: string | null) => {
    if (taxRateId === null) return noDataMessage;
    return (
      additionalData.taxRate?.find((tax) => tax.id === taxRateId)?.value ??
      noDataMessage
    );
  };

  const findContractorInfo = (contractorId: string) => {
    return (
      additionalData.contractors?.find(
        (contractor) => contractor.id === contractorId,
      )?.name ?? noDataMessage
    );
  };

  const handleAddNewField = (field: string, value: string | number | null) => {
    setAddedData((prev) => {
      const newData = {
        ...prev,
        [field]: value,
      };

      if (field === "paymentDate" && isAddingNew && typeof value === "string") {
        newData.periodOpu = value;
      }

      return newData;
    });

    setFormErrors((prev) => ({
      ...prev,
      [field]: false,
    }));
    setHasUnsavedChanges(true);
  };

  const handleIgnorePeriodOpuChange = (checked: boolean) => {
    setIgnorePeriodOpu(checked);
    if (checked) {
      handleAddNewField("periodOpu", new Date().toISOString());
    } else {
      handleAddNewField("periodOpu", null);
    }
  };

  const validateForm = () => {
    const errors: Record<string, boolean> = {};
    let isValid = true;
    const requiredFields = [
      "paymentDate",
      "accountId",
      "ddsDirectoryId",
      "directionsId",
      "contractorsId",
    ];

    if (ignorePeriodOpu) {
      requiredFields.push("periodOpu");
    }

    requiredFields.forEach((field) => {
      if (field === "contractorsId") {
        if (
          addedData[field] !== null &&
          addedData[field] !== undefined &&
          typeof addedData[field] === "string" &&
          (addedData[field] as string).trim() === ""
        ) {
          errors[field] = true;
          isValid = false;
        }
      } else {
        if (
          !addedData[field as keyof typeof addedData] ||
          (typeof addedData[field as keyof typeof addedData] === "string" &&
            (addedData[field as keyof typeof addedData] as string).trim() ===
              "")
        ) {
          errors[field] = true;
          isValid = false;
        }
      }
    });

    if (
      addedData.paymentAmount === undefined ||
      addedData.paymentAmount === null ||
      addedData.paymentAmount < 0
    ) {
      errors.paymentAmount = true;
      isValid = false;
    }

    if (addedData.whatPayingFor && addedData.whatPayingFor.length > 255) {
      errors.whatPayingFor = true;
      isValid = false;
    }

    if (addedData.comment && addedData.comment.length > 500) {
      errors.comment = true;
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleAddSubmit = () => {
    if (validateForm()) {
      onAddNew(addedData);
      setAddedData({
        paymentDate: new Date().toISOString(),
        periodOpu: new Date().toISOString(),
        paymentAmount: 0,
      });
      setFormErrors({});
      setHasUnsavedChanges(false);
      setIgnorePeriodOpu(false);
      onCancelAdd();
    }
  };

  const handleAddCancel = () => {
    setAddedData({
      paymentDate: new Date().toISOString(),
      periodOpu: new Date().toISOString(),
      paymentAmount: 0,
    });
    setFormErrors({});
    setHasUnsavedChanges(false);
    setIgnorePeriodOpu(false);
    onCancelAdd();
  };

  const renderEditableCell = (
    row: Row<TransactionLogDataModifyState>,
    field: FieldNames,
    content: React.ReactNode,
  ) => {
    const isEditing = editingId === row.original.id && editingField === field;
    const isIgnoringDate =
      editingIgnorePeriodOpu[row.original.id] !== undefined
        ? editingIgnorePeriodOpu[row.original.id]
        : row.original.periodOpu !== null;

    const handleEditingIgnorePeriodOpuChange = (checked: boolean) => {
      setEditingIgnorePeriodOpu((prev) => ({
        ...prev,
        [row.original.id]: checked,
      }));

      if (!checked) {
        onAcceptChange(row.original.id, "periodOpu", null);
        onCancelChange();
      }
    };

    return isEditing ? (
      <div className="relative h-full min-h-[68px] w-full">
        {field === "periodOpu" ? (
          <div className="flex min-h-[60px] flex-col gap-1.5 px-1 py-1 xl:flex-row xl:items-center">
            <div className="relative z-10 flex items-center gap-2 px-2">
              <Checkbox
                id={`ignore-period-opu-${row.original.id}`}
                checked={isIgnoringDate}
                onCheckedChange={handleEditingIgnorePeriodOpuChange}
                className="size-4 rounded border border-gray-200"
              />
            </div>
            {isIgnoringDate ? (
              <div className="relative w-full xl:flex-1">
                <TransactionLogFormDate
                  id={row.original.id}
                  field={field}
                  initialValue={String(row.original[field])}
                  onSubmit={onAcceptChange}
                  onCancel={onCancelChange}
                  fixMode={true}
                  noAbsolute={true}
                />
              </div>
            ) : (
              <span className="px-2 text-[13px] italic text-gray-500">
                Дата не учитывается
              </span>
            )}
          </div>
        ) : field === "paymentDate" ? (
          <TransactionLogFormDate
            id={row.original.id}
            field={field}
            initialValue={String(row.original[field])}
            onSubmit={onAcceptChange}
            onCancel={onCancelChange}
            fixMode={true}
            noAbsolute={true}
          />
        ) : field === "comment" ||
          field === "whatPayingFor" ||
          field === "paymentAmount" ? (
          <TransactionLogFormField
            id={row.original.id}
            field={field}
            initialValue={row.original[field] as string | number}
            onSubmit={onAcceptChange}
            onCancel={onCancelChange}
            placeholder={fieldLabels[field]}
            additionalData={additionalData}
          />
        ) : (
          <TransactionLogFormSelect
            id={row.original.id}
            field={field}
            initialValue={String(row.original[field] || "")}
            autoOpen={true}
            onSubmit={onAcceptChange}
            onCancel={onCancelChange}
            placeholder={fieldLabels[field]}
            additionalData={additionalData}
          />
        )}
      </div>
    ) : (
      <div
        className={`flex h-full w-full min-w-0 ${
          field === "paymentDate" ||
          field === "periodOpu" ||
          field === "paymentAmount"
            ? "items-center whitespace-nowrap"
            : "items-start whitespace-normal break-words"
        }`}
      >
        {content}
      </div>
    );
  };

  // Вспомогательная функция для рендеринга сортируемого заголовка
  const renderSortableHeader = (
    column: Column<TransactionLogDataModifyState, unknown>,
    title: string,
  ) => {
    return (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="h-auto w-full items-start justify-start gap-1 rounded-xl px-0 py-0 text-[9px] font-semibold tracking-[0.02em] text-slate-500 hover:bg-transparent hover:text-slate-700 min-[1680px]:py-0.5 min-[1680px]:text-[10px]"
      >
        <span className="min-w-0 whitespace-normal break-words text-left leading-4 min-[1680px]:leading-[1.1rem]">
          {title}
        </span>
        <ArrowUpDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
      </Button>
    );
  };

  const allSelected = data.length > 0 && data.every((d) => d.isSelected);
  const someSelected = data.some((d) => d.isSelected);
  const selectAllState: boolean | "indeterminate" =
    someSelected && !allSelected ? "indeterminate" : allSelected;

  const toggleAll = (checked: boolean) => {
    data.forEach((item) => {
      onSelectionChange(item.id, checked);
    });
  };

  const getDesktopColumnWidthClassName = (columnId: string) => {
    switch (columnId) {
      case "isSelected":
        return "w-[44px] min-w-[44px] min-[1680px]:w-[56px] min-[1680px]:min-w-[56px]";
      case "paymentDate":
      case "periodOpu":
        return "w-[96px] min-w-[96px] min-[1680px]:w-[122px] min-[1680px]:min-w-[122px]";
      case "paymentAmount":
        return "w-[104px] min-w-[104px] min-[1680px]:w-[116px] min-[1680px]:min-w-[116px]";
      case "accountId":
        return "w-[130px] min-w-[130px] min-[1680px]:w-[160px] min-[1680px]:min-w-[160px]";
      case "ddsDirectoryId":
        return "w-[165px] min-w-[165px] min-[1680px]:w-[210px] min-[1680px]:min-w-[210px]";
      case "directionsId":
        return "w-[125px] min-w-[125px] min-[1680px]:w-[150px] min-[1680px]:min-w-[150px]";
      case "taxRateId":
        return "w-[108px] min-w-[108px] min-[1680px]:w-[132px] min-[1680px]:min-w-[132px]";
      case "contractorsId":
        return "w-[150px] min-w-[150px] min-[1680px]:w-[190px] min-[1680px]:min-w-[190px]";
      case "whatPayingFor":
        return "w-[170px] min-w-[170px] min-[1680px]:w-[210px] min-[1680px]:min-w-[210px]";
      case "comment":
        return "w-[170px] min-w-[170px] min-[1680px]:w-[210px] min-[1680px]:min-w-[210px]";
      default:
        return "";
    }
  };

  const getTableCellClassName = (
    cellIndex: number,
    totalCells: number,
    isSelectedRow: boolean,
    isEditingRow: boolean,
    isUnallocatedRow: boolean,
  ) => {
    const firstCell = cellIndex === 0;
    const lastCell = cellIndex === totalCells - 1;

    const tone = isSelectedRow
      ? "border-blue-200 bg-blue-50/35"
      : isEditingRow
        ? "border-amber-200 bg-amber-50/35"
        : isUnallocatedRow
          ? "border-amber-200 bg-amber-50/40 group-hover/row:border-amber-300 group-hover/row:bg-amber-50/70"
          : "border-slate-200/95 bg-white group-hover/row:border-slate-300 group-hover/row:bg-slate-50/70";

    return [
      cellIndex === 0
        ? "w-[44px] min-w-[44px] min-[1680px]:w-[56px] min-[1680px]:min-w-[56px]"
        : "min-w-0",
      "min-h-[64px] border-y px-2 py-2 align-top text-[11px] leading-[1.15rem] text-slate-800 shadow-[0_10px_24px_-24px_rgba(15,23,42,0.18)] transition-all duration-200 min-[1680px]:min-h-[76px] min-[1680px]:px-2.5 min-[1680px]:py-2.5 min-[1680px]:text-[12px] min-[1680px]:leading-5",
      tone,
      firstCell
        ? "rounded-l-[14px] border-l pl-2.5 min-[1680px]:rounded-l-[16px] min-[1680px]:pl-3"
        : "",
      !firstCell ? "border-l-0" : "",
      lastCell
        ? "rounded-r-[14px] border-r pr-2.5 min-[1680px]:rounded-r-[16px] min-[1680px]:pr-3"
        : "",
    ].join(" ");
  };

  const addRowCellClassName = (cellIndex: number, totalCells: number) => {
    const firstCell = cellIndex === 0;
    const lastCell = cellIndex === totalCells - 1;

    return [
      cellIndex === 0
        ? "w-[44px] min-w-[44px] min-[1680px]:w-[56px] min-[1680px]:min-w-[56px]"
        : "min-w-0",
      "min-h-[64px] border-y border-amber-200/90 bg-amber-50/45 px-2 py-2 align-middle text-[11px] leading-[1.15rem] text-slate-800 shadow-[0_10px_24px_-24px_rgba(245,158,11,0.24)] min-[1680px]:min-h-[76px] min-[1680px]:px-2.5 min-[1680px]:py-2.5 min-[1680px]:text-[12px] min-[1680px]:leading-5",
      firstCell
        ? "rounded-l-[14px] border-l pl-2.5 min-[1680px]:rounded-l-[16px] min-[1680px]:pl-3"
        : "",
      !firstCell ? "border-l-0" : "",
      lastCell
        ? "rounded-r-[14px] border-r pr-2.5 min-[1680px]:rounded-r-[16px] min-[1680px]:pr-3"
        : "",
    ].join(" ");
  };

  const columns: ColumnDef<TransactionLogDataModifyState>[] = [
    {
      accessorKey: "id",
      header: "ID",
      enableHiding: true,
    },
    {
      accessorKey: "isSelected",
      header: () => (
        <div className="flex items-center justify-start pl-2">
          <Checkbox
            checked={selectAllState}
            onCheckedChange={(val) => toggleAll(val as boolean)}
          />
        </div>
      ), // Чекбоксы не сортируем
      cell: ({ row }) => {
        return (
          <div className="flex items-center justify-start pl-2">
            <Checkbox
              checked={row.original.isSelected}
              onCheckedChange={(checked) =>
                onSelectionChange(row.original.id, checked as boolean)
              }
            />
          </div>
        );
      },
    },
    {
      accessorKey: "paymentDate",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[1]),
      cell: ({ row }) => {
        const date = new Date(row.original.paymentDate);
        return renderEditableCell(
          row,
          "paymentDate",
          date.toLocaleDateString("ru-RU"),
        );
      },
    },
    {
      accessorKey: "accountId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[2]),
      cell: ({ row }) => {
        const accountInfo = findAccountInfo(row.original.accountId);
        const result = accountInfo ? accountInfo : "—";
        return renderEditableCell(row, "accountId", result);
      },
    },
    {
      accessorKey: "ddsDirectoryId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[3]),
      cell: ({ row }) => {
        return renderEditableCell(
          row,
          "ddsDirectoryId",
          renderDDSDirectoryValue(row.original.ddsDirectoryId),
        );
      },
    },
    {
      accessorKey: "directionsId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[4]),
      cell: ({ row }) => {
        const directionInfo = findDirectionInfo(row.original.directionsId);
        return renderEditableCell(row, "directionsId", directionInfo || "—");
      },
    },
    {
      accessorKey: "periodOpu",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[5]),
      cell: ({ row }) => {
        const periodOpu = row.original.periodOpu;
        let displayValue = "—";

        if (periodOpu !== null) {
          const date = new Date(periodOpu);
          displayValue = date.toLocaleDateString("ru-RU");
        }

        return renderEditableCell(row, "periodOpu", displayValue);
      },
    },
    {
      accessorKey: "paymentAmount",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[6]),
      cell: ({ row }) => {
        return renderEditableCell(
          row,
          "paymentAmount",
          renderPaymentAmountValue(
            row.original.paymentAmount,
            row.original.ddsDirectoryId,
          ),
        );
      },
    },
    {
      accessorKey: "taxRateId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[7]),
      cell: ({ row }) => {
        const taxInfo = findTaxRateInfo(row.original.taxRateId ?? null);
        return renderEditableCell(
          row,
          "taxRateId",
          taxInfo === noDataMessage || taxInfo === null
            ? "\u2014"
            : `${taxInfo}%`,
        );
      },
    },
    {
      accessorKey: "contractorsId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[8]),
      cell: ({ row }) => {
        const contractorInfo = findContractorInfo(
          String(row.original.contractorsId),
        );
        return renderEditableCell(row, "contractorsId", contractorInfo || "—");
      },
    },
    {
      accessorKey: "whatPayingFor",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[9]),
      cell: ({ row }) => {
        return renderEditableCell(
          row,
          "whatPayingFor",
          row.original.whatPayingFor || "—",
        );
      },
    },
    {
      accessorKey: "comment",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[10]),
      cell: ({ row }) => {
        return renderEditableCell(row, "comment", row.original.comment || "—");
      },
    },
  ];

  const orderedColumnIds = useMemo(() => {
    const pinnedIds = new Set(pinnedColumnIds);
    const pinnedDataColumnIds = TRANSACTION_LOG_DATA_COLUMN_IDS.filter(
      (columnId) => pinnedIds.has(columnId),
    );
    const unpinnedDataColumnIds = TRANSACTION_LOG_DATA_COLUMN_IDS.filter(
      (columnId) => !pinnedIds.has(columnId),
    );

    return [
      "id",
      "isSelected",
      ...pinnedDataColumnIds,
      ...unpinnedDataColumnIds,
    ];
  }, [pinnedColumnIds]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting, // Передаем обработчик
    state: {
      sorting, // Передаем стейт
      columnOrder: orderedColumnIds,
      columnVisibility: {
        id: false,
      },
    },
  });

  const tableVisibleColumnIds = table
    .getVisibleLeafColumns()
    .map((column) => column.id);
  const tableVisibleColumnIdsKey = tableVisibleColumnIds.join("|");
  const pinnedColumnIdSet = new Set(pinnedColumnIds);
  const stickyColumnIdSet = new Set(
    pinnedColumnIds.length
      ? ["isSelected", ...pinnedColumnIds]
      : pinnedColumnIds,
  );
  const pinnedVisibleColumnIds = tableVisibleColumnIds.filter((columnId) =>
    stickyColumnIdSet.has(columnId),
  );
  const lastPinnedColumnId =
    pinnedColumnIds[pinnedColumnIds.length - 1] ?? null;
  const getDesktopColumnWidth = (columnId: string) => {
    const measuredWidth = measuredColumnWidths[columnId];

    if (measuredWidth) {
      return measuredWidth;
    }

    const fallback = TRANSACTION_LOG_DESKTOP_COLUMN_WIDTHS[columnId];
    return fallback ? (isWideDesktop ? fallback.wide : fallback.default) : 0;
  };
  let pinnedColumnLeft = 0;
  const pinnedColumnLeftOffsets = pinnedVisibleColumnIds.reduce<
    Record<string, number>
  >((offsets, columnId) => {
    offsets[columnId] = pinnedColumnLeft;
    pinnedColumnLeft += getDesktopColumnWidth(columnId);
    return offsets;
  }, {});

  useEffect(() => {
    const visibleColumnIds = tableVisibleColumnIdsKey
      ? tableVisibleColumnIdsKey.split("|")
      : [];

    const updateMeasuredColumnWidths = () => {
      const nextWidths: Record<string, number> = {};

      visibleColumnIds.forEach((columnId) => {
        const element = headerCellRefs.current[columnId];

        if (!element) {
          return;
        }

        const width = Math.round(element.getBoundingClientRect().width);

        if (width > 0) {
          nextWidths[columnId] = width;
        }
      });

      setMeasuredColumnWidths((current) => {
        const hasChanges = Object.entries(nextWidths).some(
          ([columnId, width]) => current[columnId] !== width,
        );

        return hasChanges ? { ...current, ...nextWidths } : current;
      });
    };

    updateMeasuredColumnWidths();

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updateMeasuredColumnWidths);

    visibleColumnIds.forEach((columnId) => {
      const element = headerCellRefs.current[columnId];

      if (element) {
        resizeObserver?.observe(element);
      }
    });

    window.addEventListener("resize", updateMeasuredColumnWidths);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateMeasuredColumnWidths);
    };
  }, [tableVisibleColumnIdsKey]);

  const togglePinnedColumn = useCallback((columnId: string) => {
    if (!TRANSACTION_LOG_PINNABLE_COLUMN_IDS.has(columnId)) {
      return;
    }

    setPinnedColumnIds((current) => {
      const nextIds = new Set(current);

      if (nextIds.has(columnId)) {
        nextIds.delete(columnId);
      } else {
        nextIds.add(columnId);
      }

      return TRANSACTION_LOG_DATA_COLUMN_IDS.filter((id) => nextIds.has(id));
    });
  }, []);

  const getPinnedColumnStyle = (
    columnId: string,
    placement: "header" | "cell" = "cell",
  ): React.CSSProperties | undefined => {
    if (!stickyColumnIdSet.has(columnId)) {
      return undefined;
    }

    return {
      position: "sticky",
      left: `${pinnedColumnLeftOffsets[columnId] ?? 0}px`,
      ...(placement === "header"
        ? { backgroundColor: "rgba(255, 255, 255, 0.96)" }
        : {}),
    };
  };

  const getPinnedColumnClassName = (
    columnId: string,
    placement: "header" | "cell" = "cell",
  ) => {
    if (!stickyColumnIdSet.has(columnId)) {
      return "";
    }

    return [
      placement === "header"
        ? pinnedColumnIdSet.has(columnId)
          ? "z-40 text-blue-700"
          : "z-40"
        : "z-30",
      "backdrop-blur",
      lastPinnedColumnId === columnId
        ? "border-r border-blue-200/90 shadow-[8px_0_18px_-14px_rgba(37,99,235,0.35)]"
        : "",
    ].join(" ");
  };

  const renderColumnPinButton = (columnId: string) => {
    if (!TRANSACTION_LOG_PINNABLE_COLUMN_IDS.has(columnId)) {
      return null;
    }

    const isPinned = pinnedColumnIdSet.has(columnId);
    const label = isPinned ? UNPIN_COLUMN_LABEL : PIN_COLUMN_LABEL;

    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        onClick={(event) => {
          event.stopPropagation();
          togglePinnedColumn(columnId);
        }}
        className={`h-5 w-5 shrink-0 rounded-md border p-0 min-[1680px]:h-6 min-[1680px]:w-6 ${
          isPinned
            ? "border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700"
            : "border-transparent text-slate-300 hover:border-slate-200 hover:bg-slate-100 hover:text-slate-500"
        }`}
      >
        <Pin
          className={`h-3 w-3 min-[1680px]:h-3.5 min-[1680px]:w-3.5 ${
            isPinned ? "fill-blue-500" : ""
          }`}
        />
      </Button>
    );
  };

  useEffect(() => {
    setVisibleRowsLimit(TRANSACTION_LOG_CHUNK_SIZE);
  }, [data, sorting]);

  const rows = table.getRowModel().rows;
  const visibleRows = useMemo(
    () => rows.slice(0, visibleRowsLimit),
    [rows, visibleRowsLimit],
  );
  const hasMoreRows = visibleRows.length < rows.length;
  const floatingHeaderLayout = useFloatingTableHeader({
    active: !isLoading && rows.length > 0,
    containerRef: desktopTableContainerRef,
    headerRef: desktopHeaderRowRef,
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
          TRANSACTION_LOG_HEADER_HEIGHT,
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
  const floatingHeaderHeight = Math.max(
    floatingHeaderLayout.height,
    TRANSACTION_LOG_HEADER_HEIGHT,
  );
  const floatingHeaderColumns = useMemo(() => {
    let left = 0;

    return tableVisibleColumnIds.map((columnId) => {
      const width = getDesktopColumnWidth(columnId);
      const column = { columnId, left, width };

      left += width;

      return column;
    });
  }, [isWideDesktop, measuredColumnWidths, tableVisibleColumnIds]);
  const floatingHeaderColumnById = useMemo(
    () =>
      new Map(
        floatingHeaderColumns.map((column) => [column.columnId, column]),
      ),
    [floatingHeaderColumns],
  );
  const floatingHeaderWidth = useMemo(
    () =>
      floatingHeaderColumns.reduce(
        (totalWidth, column) => totalWidth + column.width,
        0,
      ),
    [floatingHeaderColumns],
  );

  const loadMoreRows = useCallback(() => {
    setVisibleRowsLimit((current) =>
      Math.min(current + TRANSACTION_LOG_CHUNK_SIZE, rows.length),
    );
  }, [rows.length]);

  useEffect(() => {
    if (isLoading || !hasMoreRows) {
      return;
    }

    const element = loadMoreRef.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          loadMoreRows();
        }
      },
      {
        rootMargin: "360px 0px",
        threshold: 0.01,
      },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [hasMoreRows, isLoading, loadMoreRows, visibleRows.length]);

  const lazyLoadStatus =
    !isLoading && rows.length ? (
      <div
        ref={loadMoreRef}
        className="mt-2 flex flex-col items-center justify-center gap-2 rounded-[18px] border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-center text-xs font-medium text-slate-500 sm:flex-row sm:justify-between sm:text-left"
      >
        <span>
          Показано {visibleRows.length} из {rows.length} операций.
        </span>
        {hasMoreRows ? (
          <Button
            type="button"
            variant="outline"
            className="h-8 rounded-xl px-3 text-xs"
            onClick={loadMoreRows}
          >
            <ChevronDown className="mr-2 h-4 w-4" />
            Загрузить еще
          </Button>
        ) : (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
            Все операции показаны
          </span>
        )}
      </div>
    ) : null;
  const floatingHeader =
    floatingHeaderLayout.isVisible &&
    table.getHeaderGroups()[0] &&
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
              height: `${floatingHeaderHeight}px`,
            }}
          >
            <div
              className="relative h-full"
              style={{
                width: `${Math.max(
                  floatingHeaderWidth,
                  floatingHeaderLayout.scrollWidth,
                )}px`,
              }}
            >
              {table.getHeaderGroups()[0].headers.map((header) => {
                const column = floatingHeaderColumnById.get(header.column.id);

                if (!column) {
                  return null;
                }

                const isPinned = stickyColumnIdSet.has(header.column.id);
                const left = isPinned
                  ? (pinnedColumnLeftOffsets[header.column.id] ?? 0)
                  : column.left - floatingHeaderLayout.scrollLeft;

                return (
                  <div
                    key={header.id}
                    className={`absolute top-0 flex h-full min-w-0 whitespace-normal break-words bg-white/95 px-2 text-[8px] font-semibold leading-4 tracking-[0.02em] text-slate-500 backdrop-blur min-[1680px]:px-2.5 ${
                      isFloatingHeaderDockedToAppHeader
                        ? "items-center pb-1 pt-0.5 min-[1680px]:pb-1.5 min-[1680px]:pt-1 min-[1680px]:text-[9px]"
                        : "pb-1 pt-0.5 min-[1680px]:pb-1.5 min-[1680px]:pt-1 min-[1680px]:text-[9px]"
                    } ${
                      isPinned
                        ? pinnedColumnIdSet.has(header.column.id)
                          ? "z-20 text-blue-700"
                          : "z-20"
                        : "z-10"
                    } ${
                      isPinned && lastPinnedColumnId === header.column.id
                        ? "border-r border-blue-200/90 shadow-[8px_0_18px_-14px_rgba(37,99,235,0.35)]"
                        : ""
                    }`}
                    style={{
                      left: `${left}px`,
                      width: `${column.width}px`,
                    }}
                  >
                    {header.isPlaceholder ? null : (
                      <div className="flex min-w-0 items-start gap-1">
                        <div className="min-w-0 flex-1">
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                        </div>
                        {renderColumnPinButton(header.column.id)}
                      </div>
                    )}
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

  if (!isAddingNew && !data.length && !isLoading) {
    return (
      <EmptyState
        title="За выбранный период нет данных"
        description="Попробуйте изменить даты, добавить новую запись через кнопку «Добавить запись» или воспользоваться импортом из Excel."
      />
    );
  }
  return (
    <>
      <div className="min-[1450px]:hidden">
        <TransactionLogMobileCards
          rows={visibleRows}
          isLoading={isLoading}
          isAddingNew={isAddingNew}
          addedData={addedData}
          formErrors={formErrors}
          hasUnsavedChanges={hasUnsavedChanges}
          ignorePeriodOpu={ignorePeriodOpu}
          additionalData={additionalData}
          activeRecordId={activeRecordId}
          fieldLabels={fieldLabels}
          findAccountInfo={findAccountInfo}
          findDDSDirectoryInfo={findDDSDirectoryInfo}
          findDirectionInfo={findDirectionInfo}
          findTaxRateInfo={findTaxRateInfo}
          findContractorInfo={findContractorInfo}
          renderEditableCell={renderEditableCell}
          renderPaymentAmountValue={renderPaymentAmountValue}
          onOpenRecord={onOpenRecord}
          handleAddNewField={handleAddNewField}
          handleIgnorePeriodOpuChange={handleIgnorePeriodOpuChange}
          handleAddSubmit={handleAddSubmit}
          handleAddCancel={handleAddCancel}
          onSelectionChange={onSelectionChange}
        />
      </div>

      <div className="hidden min-[1450px]:block">
        <div ref={desktopTableContainerRef} className="pb-2">
          {floatingHeader}
          <Table className="table-fill-height w-max min-w-[1358px] table-auto border-separate text-[11px] [border-spacing:0_8px] min-[1680px]:min-w-[1480px] min-[1680px]:text-sm min-[1680px]:[border-spacing:0_10px]">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup, headerGroupIndex) => (
                <TableRow
                  key={headerGroup.id}
                  ref={
                    headerGroupIndex === 0 ? desktopHeaderRowRef : undefined
                  }
                  className="border-0 hover:bg-transparent"
                >
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      ref={(element) => {
                        headerCellRefs.current[header.column.id] = element;
                      }}
                      style={getPinnedColumnStyle(header.column.id, "header")}
                      className={`h-11 min-w-0 whitespace-normal break-words bg-transparent px-2 pb-1 pt-0.5 text-[8px] font-semibold leading-4 tracking-[0.02em] text-slate-500 first:pl-2 last:pr-2 min-[1680px]:px-2.5 min-[1680px]:pb-1.5 min-[1680px]:pt-1 min-[1680px]:text-[9px] min-[1680px]:first:pl-2.5 min-[1680px]:last:pr-2.5 ${getDesktopColumnWidthClassName(header.column.id)} ${getPinnedColumnClassName(header.column.id, "header")}`}
                    >
                      {header.isPlaceholder ? null : (
                        <div className="flex min-w-0 items-start gap-1">
                          <div className="min-w-0 flex-1">
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                          </div>
                          {renderColumnPinButton(header.column.id)}
                        </div>
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            {isLoading ? (
              <TableBody>
                <TableRow>
                  <TableCell colSpan={columns.length} className="text-center">
                    <Loader />
                  </TableCell>
                </TableRow>
              </TableBody>
            ) : (
              <TableBody>
                {isAddingNew && (
                  <TableRow className="group/new h-[64px] border-0 bg-transparent hover:bg-transparent min-[1680px]:h-[76px]">
                    <TableCell
                      className={`${addRowCellClassName(
                        0,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("isSelected")}`}
                    >
                      <div className="relative w-full"></div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        1,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("paymentDate")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormDate
                          key={`paymentDate-${addedData.paymentDate}`}
                          id="new"
                          field="paymentDate"
                          initialValue={addedData.paymentDate}
                          onSubmit={(_, __, value) =>
                            handleAddNewField("paymentDate", value)
                          }
                          onCancel={() => {}}
                          fixMode={true}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        2,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("accountId")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormSelect
                          id="new"
                          field="accountId"
                          initialValue={addedData.accountId}
                          onSubmit={(_, __, value) =>
                            handleAddNewField("accountId", value)
                          }
                          onCancel={() => {}}
                          placeholder={columnsHeaders[2]}
                          additionalData={additionalData}
                          hasError={formErrors.accountId}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        3,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("ddsDirectoryId")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormSelect
                          id="new"
                          field="ddsDirectoryId"
                          initialValue={addedData.ddsDirectoryId}
                          onSubmit={(_, __, value) =>
                            handleAddNewField("ddsDirectoryId", value)
                          }
                          onCancel={() => {}}
                          placeholder={columnsHeaders[3]}
                          additionalData={additionalData}
                          hasError={formErrors.ddsDirectoryId}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        4,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("directionsId")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormSelect
                          id="new"
                          field="directionsId"
                          initialValue={addedData.directionsId}
                          onSubmit={(_, __, value) =>
                            handleAddNewField("directionsId", value)
                          }
                          onCancel={() => {}}
                          placeholder={columnsHeaders[4]}
                          additionalData={additionalData}
                          hasError={formErrors.directionsId}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        5,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("periodOpu")}`}
                    >
                      <div className="relative flex min-h-10 w-full items-center">
                        <div className="flex w-full items-center gap-2 px-1">
                          <div className="relative z-10 flex items-center">
                            <Checkbox
                              id="ignore-period-opu"
                              checked={ignorePeriodOpu}
                              onCheckedChange={handleIgnorePeriodOpuChange}
                              className="size-4 rounded border border-gray-200"
                            />
                          </div>
                          {ignorePeriodOpu ? (
                            <div className="relative min-w-0 flex-1">
                              <TransactionLogFormDate
                                key={`periodOpu-${addedData.periodOpu}`}
                                id="new"
                                field="periodOpu"
                                initialValue={addedData.periodOpu}
                                onSubmit={(_, __, value) =>
                                  handleAddNewField("periodOpu", value)
                                }
                                onCancel={() => {}}
                                fixMode={true}
                                noAbsolute={true}
                              />
                            </div>
                          ) : (
                            <span className="px-2 text-[13px] italic text-gray-500">
                              Дата не учитывается
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        6,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("paymentAmount")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormField
                          id="new"
                          field="paymentAmount"
                          initialValue={addedData.paymentAmount}
                          onSubmit={(_, __, value) =>
                            handleAddNewField("paymentAmount", value)
                          }
                          onCancel={() => {}}
                          placeholder={columnsHeaders[6]}
                          hasError={formErrors.paymentAmount}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        7,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("taxRateId")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormSelect
                          id="new"
                          field="taxRateId"
                          initialValue={addedData.taxRateId ?? ""}
                          onSubmit={(_, __, value) =>
                            handleAddNewField("taxRateId", value)
                          }
                          onCancel={() => {}}
                          placeholder={columnsHeaders[7]}
                          additionalData={additionalData}
                          hasError={formErrors.taxRateId}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        8,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("contractorsId")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormSelect
                          id="new"
                          field="contractorsId"
                          initialValue={addedData.contractorsId ?? ""}
                          onSubmit={(_, __, value) =>
                            handleAddNewField(
                              "contractorsId",
                              value === "NULL" ? null : value,
                            )
                          }
                          onCancel={() => {}}
                          placeholder={columnsHeaders[8]}
                          additionalData={additionalData}
                          hasError={formErrors.contractorsId}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        9,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("whatPayingFor")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormField
                          id="new"
                          field="whatPayingFor"
                          initialValue={addedData.whatPayingFor ?? ""}
                          onSubmit={(_, __, value) =>
                            handleAddNewField("whatPayingFor", value)
                          }
                          onCancel={() => {}}
                          placeholder={columnsHeaders[9]}
                          hasError={formErrors.whatPayingFor}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        10,
                        columns.length,
                      )} ${getDesktopColumnWidthClassName("comment")}`}
                    >
                      <div className="relative w-full">
                        <TransactionLogFormField
                          id="new"
                          field="comment"
                          initialValue={addedData.comment ?? ""}
                          onSubmit={(_, __, value) =>
                            handleAddNewField("comment", value)
                          }
                          onCancel={() => {}}
                          placeholder={columnsHeaders[10]}
                          noAbsolute={true}
                        />
                      </div>
                    </TableCell>
                    <TableCell
                      className={`${addRowCellClassName(
                        11,
                        columns.length,
                      )} w-[84px] min-w-[84px] min-[1680px]:w-[96px] min-[1680px]:min-w-[96px]`}
                    >
                      <div className="flex min-h-9 items-center justify-end gap-1.5 min-[1680px]:min-h-10 min-[1680px]:gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleAddSubmit}
                          disabled={!hasUnsavedChanges}
                          className={!hasUnsavedChanges ? "opacity-50" : ""}
                        >
                          <Check className="h-5 w-5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleAddCancel}
                        >
                          <X className="h-5 w-5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
                {data.length
                  ? visibleRows.map((row) => {
                      const isSelectedRow = row.original.isSelected;
                      const isEditingRow = activeRecordId === row.original.id;
                      const isUnallocatedRow = isUnallocatedDdsDirectory(
                        row.original.ddsDirectoryId,
                      );
                      const visibleCells = row.getVisibleCells();

                      return (
                        <TableRow
                          key={row.id}
                          className="group/row h-[64px] border-0 bg-transparent hover:bg-transparent min-[1680px]:h-[76px]"
                          onDoubleClick={(event) => {
                            if (shouldIgnoreRecordOpen(event.target)) {
                              return;
                            }

                            onOpenRecord(row.original.id);
                          }}
                        >
                          {visibleCells.map((cell, ind) => (
                            <TableCell
                              key={cell.id}
                              style={getPinnedColumnStyle(cell.column.id)}
                              className={`${getTableCellClassName(
                                ind,
                                visibleCells.length,
                                isSelectedRow,
                                isEditingRow,
                                isUnallocatedRow,
                              )} ${getDesktopColumnWidthClassName(cell.column.id)} ${
                                cell.column.id === "isSelected"
                                  ? "cursor-default"
                                  : "cursor-pointer"
                              } ${getPinnedColumnClassName(cell.column.id)}`}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      );
                    })
                  : null}
              </TableBody>
            )}
          </Table>
        </div>
      </div>
      {lazyLoadStatus}
    </>
  );
}
