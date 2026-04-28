"use client";

import { useMemo, useRef, useState } from "react";
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  LoaderCircle,
  Trash,
} from "lucide-react";

import EmptyState from "@/components/EmptyState/EmptyState";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCostPriceDisplayDate } from "@/lib/costPrice";
import { formatCurrency } from "@/lib/utils";
import type { CostPriceRow } from "@/types/costPrice";

function InlineCostPriceEditor({
  initialValue,
  isSaving,
  onCancel,
  onCommit,
}: {
  initialValue: number | null;
  isSaving: boolean;
  onCancel: () => void;
  onCommit: (value: number) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(
    initialValue == null ? "" : String(initialValue),
  );
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateValue = ():
    | { valid: false; message: string }
    | { valid: true; value: number } => {
    const normalized = draft.trim().replace(",", ".");

    if (!normalized) {
      return { valid: false, message: "Укажите себестоимость." };
    }

    const parsedValue = Number(normalized);

    if (Number.isNaN(parsedValue)) {
      return { valid: false, message: "Введите число." };
    }

    if (parsedValue < 0) {
      return {
        valid: false,
        message: "Себестоимость не может быть отрицательной.",
      };
    }

    return { valid: true, value: parsedValue };
  };

  const handleSubmit = async () => {
    if (isSaving || isSubmitting) {
      return;
    }

    const validation = validateValue();

    if (!validation.valid) {
      setError(validation.message);
      window.requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }

    if (validation.value === (initialValue ?? null)) {
      onCancel();
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const isSaved = await onCommit(validation.value);

      if (!isSaved) {
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-w-[150px] flex-col gap-1">
      <div className="relative">
        <input
          ref={inputRef}
          autoFocus
          value={draft}
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          disabled={isSaving || isSubmitting}
          onChange={(event) => {
            setDraft(event.target.value);
            if (error) {
              setError("");
            }
          }}
          onBlur={() => {
            void handleSubmit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void handleSubmit();
            }

            if (event.key === "Escape") {
              event.preventDefault();
              onCancel();
            }
          }}
          className={`h-10 w-full rounded-xl border px-3 text-sm shadow-sm outline-none transition focus:ring-2 focus:ring-blue-200 ${
            error
              ? "border-rose-300 bg-rose-50 text-rose-900"
              : "border-blue-200 bg-white text-slate-900"
          }`}
        />

        {isSaving || isSubmitting ? (
          <LoaderCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
        ) : null}
      </div>

      {error ? <span className="text-[11px] text-rose-600">{error}</span> : null}
    </div>
  );
}

export default function CostPriceTable({
  data,
  isLoading,
  editingGuid,
  savingGuid,
  onSelectionChange,
  onStartEdit,
  onCancelEdit,
  onCommitEdit,
  onDelete,
}: {
  data: CostPriceRow[];
  isLoading: boolean;
  editingGuid: string | null;
  savingGuid: string | null;
  onSelectionChange: (guid: string, selected: boolean) => void;
  onStartEdit: (guid: string) => void;
  onCancelEdit: () => void;
  onCommitEdit: (guid: string, value: number) => Promise<boolean>;
  onDelete?: (guid: string) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "costPriceAmount", desc: true },
  ]);

  const allSelected = data.length > 0 && data.every((row) => row.isSelected);
  const selectedCount = data.filter((row) => row.isSelected).length;
  const hasPartialSelection = selectedCount > 0 && !allSelected;

  const columns = useMemo<ColumnDef<CostPriceRow>[]>(
    () => [
      {
        id: "select",
        header: () => (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={allSelected}
              aria-label={
                hasPartialSelection
                  ? "Выбрана часть строк"
                  : "Выбрать все строки"
              }
              onCheckedChange={(checked) => {
                const nextSelected = Boolean(checked);
                data.forEach((row) => {
                  onSelectionChange(row.guid, nextSelected);
                });
              }}
            />
          </div>
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={row.original.isSelected}
              aria-label="Выбрать строку"
              onCheckedChange={(checked) =>
                onSelectionChange(row.original.guid, Boolean(checked))
              }
            />
          </div>
        ),
        enableSorting: false,
      },
      {
        accessorKey: "deliveryDate",
        header: "Дата поставки",
        cell: ({ row }) =>
          row.original.deliveryDate
            ? formatCostPriceDisplayDate(row.original.deliveryDate)
            : "",
      },
      {
        accessorKey: "barcode",
        header: "Баркод",
        cell: ({ row }) => row.original.barcode || "—",
      },
      {
        accessorKey: "wbArticle",
        header: "Артикул WB",
        cell: ({ row }) => row.original.wbArticle || "—",
      },
      {
        accessorKey: "brandName",
        header: "Бренд",
        cell: ({ row }) => row.original.brandName || "—",
      },
      {
        accessorKey: "sellersArticle",
        header: "Артикул",
        cell: ({ row }) => row.original.sellersArticle || "—",
      },
      {
        accessorKey: "size",
        header: "Размер",
        cell: ({ row }) => row.original.size || "—",
      },
      {
        accessorKey: "subjectName",
        header: "Наименование товара",
        cell: ({ row }) => row.original.subjectName || "—",
      },
      {
        accessorKey: "deliveryNumber",
        header: "№ Поставки",
        cell: ({ row }) =>
          row.original.deliveryNumber == null
            ? "—"
            : String(row.original.deliveryNumber),
      },
      {
        accessorKey: "costPriceAmount",
        header: () => (
          <div className="cursor-pointer select-none">Себестоимость</div>
        ),
        enableSorting: true,
        sortingFn: (firstRow, secondRow) => {
          const firstValue = firstRow.original.costPriceAmount ?? -1;
          const secondValue = secondRow.original.costPriceAmount ?? -1;
          return firstValue === secondValue
            ? 0
            : firstValue > secondValue
              ? 1
              : -1;
        },
        cell: ({ row }) => {
          const isEditing = editingGuid === row.original.guid;

          if (isEditing) {
            return (
              <InlineCostPriceEditor
                initialValue={row.original.costPriceAmount}
                isSaving={savingGuid === row.original.guid}
                onCancel={onCancelEdit}
                onCommit={(value) => onCommitEdit(row.original.guid, value)}
              />
            );
          }

          return (
            <button
              type="button"
              className="w-full rounded-xl px-2 py-2 text-left transition hover:bg-blue-50"
              onClick={() => onStartEdit(row.original.guid)}
            >
              {row.original.costPriceAmount == null ? (
                <span className="text-red-400">Введите данные</span>
              ) : (
                <span className="font-medium text-slate-900">
                  {formatCurrency(row.original.costPriceAmount)}
                </span>
              )}
            </button>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) =>
          onDelete ? (
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDelete(row.original.guid)}
              >
                <Trash className="h-5 w-5" />
              </Button>
            </div>
          ) : null,
      },
    ],
    [
      allSelected,
      data,
      editingGuid,
      hasPartialSelection,
      onCancelEdit,
      onCommitEdit,
      onDelete,
      onSelectionChange,
      onStartEdit,
      savingGuid,
    ],
  );

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (!isLoading && data.length === 0) {
    return (
      <EmptyState
        title="За выбранный период нет данных"
        description="Измените фильтры или загрузите Excel, чтобы продолжить работу."
        height="h-[360px]"
      />
    );
  }

  return (
    <Table className="table-fill-height table-natural-width">
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id} className="border-b border-slate-200">
            {headerGroup.headers.map((header) => {
              const isSorted = header.column.getIsSorted();
              const canSort = header.column.getCanSort();

              return (
                <TableHead
                  key={header.id}
                  onClick={
                    canSort ? header.column.getToggleSortingHandler() : undefined
                  }
                  className={`bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 ${
                    canSort ? "cursor-pointer select-none" : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                    </span>
                    {canSort ? (
                      isSorted === "asc" ? (
                        <ArrowUp className="h-4 w-4 text-blue-600" />
                      ) : isSorted === "desc" ? (
                        <ArrowDown className="h-4 w-4 text-blue-600" />
                      ) : (
                        <ArrowUpDown className="h-4 w-4 text-slate-400" />
                      )
                    ) : null}
                  </div>
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>

      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell
              colSpan={columns.length}
              className="h-[320px] bg-white text-center"
            >
              <div className="flex items-center justify-center gap-3 text-slate-500">
                <LoaderCircle className="h-5 w-5 animate-spin" />
                <span>Загружаем данные...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          table.getRowModel().rows.map((row, index) => (
            <TableRow
              key={row.id}
              className={`border-y border-white ${
                row.original.isSelected
                  ? "bg-blue-50"
                  : index % 2 === 0
                    ? "bg-white"
                    : "bg-slate-50/80"
              }`}
            >
              {row.getVisibleCells().map((cell, cellIndex) => (
                <TableCell
                  key={cell.id}
                  className={`${cellIndex === 0 ? "rounded-l-[18px]" : ""} ${
                    cellIndex === row.getVisibleCells().length - 1
                      ? "rounded-r-[18px]"
                      : ""
                  }`}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
