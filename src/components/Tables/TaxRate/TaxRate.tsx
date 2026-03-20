"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  ColumnDef,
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
import { Trash, Check, X } from "lucide-react";
import { TaxRateForm } from "@/components/Forms/TaxRate/TaxRateForm";
import { TaxRateData } from "@/types/types";

/* -------------------- TYPES -------------------- */

type TaxRateField = "name" | "value" | "periodStart" | "periodEnd";

interface TaxRateTableProps {
  data: TaxRateData[];
  isLoading?: boolean;
  onDeleteRate: (id: number | string) => void;
  onAcceptChangeRate: (
    id: number | string,
    key: TaxRateField,
    value: string | number
  ) => void;
  onCancelChangeRate: () => void;

  // props for "add new" functionality (parent should control isAddedNew and handlers)
  isAddedNew: boolean;
  setAddedNew: (value: boolean) => void;
  onCancelAddRate: () => void;
  onAcceptAddRate: (data: TaxRateData) => void;
}

/* -------------------- COMPONENT -------------------- */

export default function TaxRateTable({
  data,
  isLoading,
  onDeleteRate,
  onAcceptChangeRate,
  onCancelChangeRate,
  isAddedNew,
  setAddedNew,
  onCancelAddRate,
  onAcceptAddRate,
}: TaxRateTableProps) {
  const [editingRowId, setEditingRowId] = useState<number | string | null>(
    null
  );
  const [editingField, setEditingField] = useState<TaxRateField | null>(null);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isLongPress, setIsLongPress] = useState(false);

  const [addedData, setAddedData] = useState<TaxRateData>({
    id: "",
    name: "",
    value: 0,
    isDeleted: false,
    periodStart: "",
    periodEnd: "",
  });

  // small local state for form validation errors for the add-new row
  const [formErrors, setFormErrors] = useState<Record<string, boolean>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    if (isAddedNew) {
      setHasUnsavedChanges(true);
    } else {
      setHasUnsavedChanges(false);
      setFormErrors({});
      setAddedData({
        id: "",
        name: "",
        value: 0,
        isDeleted: false,
        periodStart: "",
        periodEnd: "",
      });
    }
  }, [isAddedNew]);

  const handleCancel = () => {
    setEditingRowId(null);
    setEditingField(null);
    onCancelChangeRate();
  };

  /* -------------------- HELPERS -------------------- */

  const isDate = (v: unknown): v is Date => v instanceof Date;

  const normalizeValueForField = (
    field: TaxRateField,
    value: unknown
  ): string | number => {
    if (field === "periodStart" || field === "periodEnd") {
      if (isDate(value)) return value.toISOString();

      if (typeof value === "string") {
        const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (m) {
          const y = Number(m[1]);
          const mon = Number(m[2]) - 1;
          const d = Number(m[3]);
          return new Date(Date.UTC(y, mon, d)).toISOString();
        }
        const parsed = Date.parse(value);
        return isNaN(parsed) ? "" : new Date(parsed).toISOString();
      }

      if (typeof value === "number" && !isNaN(value)) {
        return new Date(value).toISOString();
      }

      return "";
    }

    if (typeof value === "string" || typeof value === "number") {
      return value;
    }

    return "";
  };

  const handleAddNewField = (field: TaxRateField, value: unknown) => {
    const normalized = normalizeValueForField(field, value);

    // update addedData — cast whole object back to TaxRateData to keep TS happy
    setAddedData((prev) => {
      const next = { ...prev, [field]: normalized } as unknown as TaxRateData;
      return next;
    });

    setFormErrors((prev) => ({
      ...prev,
      [String(field)]: false,
    }));

    setHasUnsavedChanges(true);
  };

  const validateForm = () => {
    const errors: Record<string, boolean> = {};
    let isValid = true;

    if (!addedData.name || String(addedData.name).trim() === "") {
      errors.name = true;
      isValid = false;
    }

    const numericValue =
      typeof addedData.value === "number"
        ? addedData.value
        : Number(addedData.value);
    if (isNaN(numericValue) || numericValue < 0) {
      errors.value = true;
      isValid = false;
    }

    if (
      !addedData.periodStart ||
      isNaN(Date.parse(String(addedData.periodStart)))
    ) {
      errors.periodStart = true;
      isValid = false;
    }

    if (
      !addedData.periodEnd ||
      isNaN(Date.parse(String(addedData.periodEnd)))
    ) {
      errors.periodEnd = true;
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleAddSubmit = () => {
    // mark that user attempted to add (parent may show spinner)
    setAddedNew(true);

    if (validateForm()) {
      const tempId = `TEMP_ID-${Date.now()}`;
      const newRecord: TaxRateData = {
        ...addedData,
        id: tempId,
        isDeleted: false,
      };

      onAcceptAddRate(newRecord);

      // reset local state
      setAddedData({
        id: "",
        name: "",
        value: 0,
        isDeleted: false,
        periodStart: "",
        periodEnd: "",
      });
      setFormErrors({});
      setHasUnsavedChanges(false);
      onCancelAddRate();
    }
  };

  const handleAddCancel = () => {
    // reset and tell parent to close add mode
    setAddedData({
      id: "",
      name: "",
      value: 0,
      isDeleted: false,
      periodStart: "",
      periodEnd: "",
    });
    setFormErrors({});
    setHasUnsavedChanges(false);
    onCancelAddRate();
  };

  /* -------------------- TABLE -------------------- */

  const columnsHeaders = [
    "Наименование",
    "Ставка, %",
    "Начало периода",
    "Конец периода",
  ];

  const makeEditableCell = (
    field: TaxRateField,
    header: string
  ): ColumnDef<TaxRateData> => ({
    accessorKey: field,
    header,
    cell: ({ row }) => {
      const isEditing =
        editingRowId === row.original.id && editingField === field;

      const dateInputValue = row.original[field]
        ? String(row.original[field]).slice(0, 10)
        : "";

      const initialValue =
        field === "value" ? String(row.original.value) : dateInputValue || row.original.name;

      return isEditing ? (
        <div className="relative w-full h-full">
          <TaxRateForm
            id={String(editingRowId ?? "")}
            field={field}
            initialValue={initialValue}
            onSubmit={(_, f, v) => {
              const normalized = normalizeValueForField(
                f as TaxRateField,
                v
              );
              onAcceptChangeRate(row.original.id, f as TaxRateField, normalized);
            }}
            onCancel={handleCancel}
            placeholder={header}
          />
        </div>
      ) : (
        <div
          className="w-full h-full"
          onDoubleClick={() => handleDoubleClick(row.original.id, field)}
          onTouchStart={() => handleTouchStartMobile(row.original.id, field)}
          onTouchEnd={handleTouchEndMobile}
          onTouchCancel={handleTouchEndMobile}
        >
          {field === "periodStart" || field === "periodEnd"
            ? row.original[field]
              ? new Date(row.original[field]!).toLocaleDateString()
              : "—"
            : row.original[field] ?? "—"}
        </div>
      );
    },
  });

  const columns: ColumnDef<TaxRateData>[] = [
    makeEditableCell("name", columnsHeaders[0]),
    makeEditableCell("value", columnsHeaders[1]),
    makeEditableCell("periodStart", columnsHeaders[2]),
    makeEditableCell("periodEnd", columnsHeaders[3]),
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDeleteRate(row.original.id)}
          >
            <Trash className="h-5 w-5" />
          </Button>
        </div>
      ),
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  /* -------------------- EVENTS -------------------- */

  const handleLongPressStartMobile = (
    rowId: number | string,
    field: TaxRateField
  ) => {
    longPressTimeoutRef.current = setTimeout(() => {
      setIsLongPress(true);
      setEditingRowId(rowId);
      setEditingField(field);
    }, 500);
  };

  const handleLongPressEndMobile = () => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    setIsLongPress(false);
  };

  const handleTouchStartMobile = (
    rowId: number | string,
    field: TaxRateField
  ) => {
    handleLongPressStartMobile(rowId, field);
  };

  const handleTouchEndMobile = () => {
    handleLongPressEndMobile();
  };

  const handleDoubleClick = (rowId: number | string, field: TaxRateField) => {
    if (!isLongPress) {
      setEditingRowId(rowId);
      setEditingField(field);
    }
  };

  /* -------------------- RENDER -------------------- */

  return (
    <Table className="text-sm sm:text-base">
      <TableHeader>
        {table.getHeaderGroups().map((hg) => (
          <TableRow key={hg.id}>
            {hg.headers.map((h) => (
              <TableHead key={h.id}>
                {h.isPlaceholder
                  ? null
                  : flexRender(h.column.columnDef.header, h.getContext())}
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
          {/* Add-new row UI */}
          {isAddedNew && (
            <TableRow className="h-[71px]">
              <TableCell>
                <TaxRateForm
                  id="new"
                  field="name"
                  initialValue={addedData.name}
                  onSubmit={(_, __, value) => handleAddNewField("name", value)}
                  onCancel={() => {}}
                  placeholder={columnsHeaders[0]}
                  hasError={!!formErrors.name}
                />
              </TableCell>

              <TableCell>
                <TaxRateForm
                  id="new"
                  field="value"
                  initialValue={String(addedData.value)}
                  onSubmit={(_, __, value) => handleAddNewField("value", value)}
                  onCancel={() => {}}
                  placeholder={columnsHeaders[1]}
                  hasError={!!formErrors.value}
                />
              </TableCell>

              <TableCell>
                <TaxRateForm
                  id="new"
                  field="periodStart"
                  initialValue={
                    addedData.periodStart ? String(addedData.periodStart).slice(0, 10) : ""
                  }
                  onSubmit={(_, __, value) => handleAddNewField("periodStart", value)}
                  onCancel={() => {}}
                  placeholder={columnsHeaders[2]}
                  hasError={!!formErrors.periodStart}
                />
              </TableCell>

              <TableCell>
                <TaxRateForm
                  id="new"
                  field="periodEnd"
                  initialValue={
                    addedData.periodEnd ? String(addedData.periodEnd).slice(0, 10) : ""
                  }
                  onSubmit={(_, __, value) => handleAddNewField("periodEnd", value)}
                  onCancel={() => {}}
                  placeholder={columnsHeaders[3]}
                  hasError={!!formErrors.periodEnd}
                />
              </TableCell>

              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleAddSubmit}
                    disabled={!hasUnsavedChanges}
                    className={!hasUnsavedChanges ? "opacity-50" : ""}
                  >
                    <Check className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={handleAddCancel}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )}

          {/* Existing rows */}
          {data.length ? (
            table.getRowModel().rows.map((row, i) => (
              <TableRow
                key={row.id}
                className={`${
                  i % 2 === 0 ? "bg-slate-50" : "bg-slate-100"
                } h-[71px] border-y-2 border-white`}
              >
                {row.getVisibleCells().map((cell, ind) => (
                  <TableCell
                    key={cell.id}
                    className={`${
                      ind === 0 ? "rounded-l-xl pl-6" : ""
                    } ${
                      ind === row.getVisibleCells().length - 1
                        ? "rounded-r-xl"
                        : ""
                    }`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            !isAddedNew && (
              <TableRow>
                <TableCell colSpan={columns.length} className="text-center">
                  Нет данных
                </TableCell>
              </TableRow>
            )
          )}
        </TableBody>
      )}
    </Table>
  );
}
