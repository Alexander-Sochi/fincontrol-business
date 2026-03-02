"use client";
import EmptyState from "@/components/EmptyState/EmptyState";
import { Checkbox } from "@/components/ui/checkbox";
import React, { useState, useRef } from "react";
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
import { Check, X, ArrowUpDown } from "lucide-react"; 
import { formatCurrency } from "@/lib/utils";
import { TransactionLogDataModifyState, AdditionalDataTransaction } from "@/types/types";
import {
  TransactionLogFormSelect,
  TransactionLogFormDate,
  TransactionLogFormField,
  FieldNames
} from "@/components/Forms/TransactionLog/TransactionLogForms";

interface TransactionLogProps {
  data: TransactionLogDataModifyState[];
  additionalData: Partial<AdditionalDataTransaction>;
  isLoading: boolean;
  editingId: string | null;
  editingField: FieldNames | null;
  onEdit: (id: string, field: FieldNames) => void;
  onAcceptChange: (id: string, key: string, value: string | number | null) => void;
  onCancelChange: () => void;
  isAddingNew: boolean;
  onAddNew: (data: Partial<TransactionLogDataModifyState>) => void;
  onCancelAdd: () => void;
  onSelectionChange: (id: string, selected: boolean) => void;
}

export default function TransactionLogTable({
  data,
  additionalData,
  isLoading,
  editingId,
  editingField,
  onEdit,
  onAcceptChange,
  onCancelChange,
  isAddingNew,
  onAddNew,
  onCancelAdd,
  onSelectionChange,
}: TransactionLogProps) {
  // --- STATE ---
  const [sorting, setSorting] = useState<SortingState>([]); // Стейт сортировки
  
  const [addedData, setAddedData] = useState<Partial<TransactionLogDataModifyState>>({
    paymentDate: new Date().toISOString(),
    periodOpu: new Date().toISOString(),
    paymentAmount: 0,
    whatPayingFor: "",
    comment: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, boolean>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [ignorePeriodOpu, setIgnorePeriodOpu] = useState(true);
  const [editingIgnorePeriodOpu, setEditingIgnorePeriodOpu] = useState<Record<string, boolean>>({});
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isLongPress, setIsLongPress] = useState(false);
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
    "Комментарий"
  ];

  // --- HELPER FUNCTIONS ---

  const findAccountInfo = (accountId: string) => {
    return additionalData.accounts?.find(account => account.id === accountId)?.name ?? noDataMessage;
  };

  const findDDSDirectoryInfo = (ddsDirectoryId: string) => {
    return additionalData.ddsDirectory?.find(item => item.id === ddsDirectoryId)?.name ?? noDataMessage;
  };

  const findDirectionInfo = (directionsId: string) => {
    return additionalData.directions?.find(direction => direction.id === directionsId)?.name ?? noDataMessage;
  };

  const findTaxRateInfo = (taxRateId: string | null) => {
    if (taxRateId === null) return noDataMessage
    return additionalData.taxRate?.find(tax => tax.id === taxRateId)?.value ?? noDataMessage;
  };

  const findContractorInfo = (contractorId: string) => {
    return additionalData.contractors?.find(contractor => contractor.id === contractorId)?.name ?? noDataMessage;
  };

  const handleAddNewField = (field: string, value: string | number | null) => {
    setAddedData(prev => {
      const newData = {
        ...prev,
        [field]: value
      };

      if (field === "paymentDate" && isAddingNew && typeof value === "string") {
        newData.periodOpu = value;
      }
      
      return newData;
    });
    
    setFormErrors(prev => ({
      ...prev,
      [field]: false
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
      'paymentDate',
      'accountId',
      'ddsDirectoryId',
      'directionsId',
      'contractorsId'
    ];

    if (ignorePeriodOpu) {
      requiredFields.push('periodOpu');
    }

    requiredFields.forEach(field => {
      if (field === 'contractorsId') {
        if (addedData[field] !== null && addedData[field] !== undefined && 
            (typeof addedData[field] === 'string' && 
             (addedData[field] as string).trim() === '')) {
          errors[field] = true;
          isValid = false;
        }
      } else {
        if (!addedData[field as keyof typeof addedData] ||
            (typeof addedData[field as keyof typeof addedData] === 'string' && 
             (addedData[field as keyof typeof addedData] as string).trim() === '')) {
          errors[field] = true;
          isValid = false;
        }
      }
    });

    if (addedData.paymentAmount === undefined || addedData.paymentAmount === null || addedData.paymentAmount < 0) {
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

  const handleLongPressStartMobile = (rowId: string, field: string) => {
    longPressTimeoutRef.current = setTimeout(() => {
      setIsLongPress(true);
      onEdit(rowId, field as FieldNames);
    }, 500);
  };

  const handleLongPressEndMobile = () => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    setIsLongPress(false);
  };

  const handleTouchStartMobile = (rowId: string, field: string) => {
    handleLongPressStartMobile(rowId, field);
  };

  const handleTouchEndMobile = () => {
    handleLongPressEndMobile();
  };

  const renderEditableCell = (row: Row<TransactionLogDataModifyState>, field: FieldNames, content: React.ReactNode) => {
    const isEditing = editingId === row.original.id && editingField === field;
    const isIgnoringDate = editingIgnorePeriodOpu[row.original.id] !== undefined 
      ? editingIgnorePeriodOpu[row.original.id] 
      : row.original.periodOpu !== null;
    
    const handleEditingIgnorePeriodOpuChange = (checked: boolean) => {
      setEditingIgnorePeriodOpu(prev => ({
        ...prev,
        [row.original.id]: checked
      }));
      
      if (!checked) {
        onAcceptChange(row.original.id, "periodOpu", null);
        onCancelChange();
      }
    };

    return isEditing ? (
      <div className="relative w-full h-full min-h-[60px]">
        {field === "periodOpu" ? (
          <div className="flex flex-row gap-2 p-2">
            <div className="flex items-center gap-2 z-10 relative">
              <Checkbox
                id={`ignore-period-opu-${row.original.id}`}
                checked={isIgnoringDate}
                onCheckedChange={handleEditingIgnorePeriodOpuChange}
                className="size-4 rounded border border-gray-200"
              />
            </div>
            {isIgnoringDate ? (
              <div className="relative">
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
              <span className="text-sm text-gray-500 italic">Дата не учитывается</span>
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
        ) : (
          field === "comment" || field === "whatPayingFor" || field === "paymentAmount" ? (
            <TransactionLogFormField
              id={row.original.id}
              field={field}
              initialValue={row.original[field] as string | number}
              onSubmit={onAcceptChange}
              onCancel={onCancelChange}
              placeholder={columnsHeaders[parseInt(field, 10)]}
              additionalData={additionalData}
            />
          ) : (
            <TransactionLogFormSelect
              id={row.original.id}
              field={field}
              initialValue={String(row.original[field] || '')}
              onSubmit={onAcceptChange}
              onCancel={onCancelChange}
              placeholder={columnsHeaders[parseInt(field, 10)]}
              additionalData={additionalData}
            />
          )
        )}
      </div>
    ) : (
      <div
        className="w-full h-full"
        onClick={() => !isLongPress && onEdit(row.original.id, field)}
        onTouchStart={() => handleTouchStartMobile(row.original.id, field)}
        onTouchEnd={handleTouchEndMobile}
        onTouchCancel={handleTouchEndMobile}
      >
        {content}
      </div>
    );
  };

  // Вспомогательная функция для рендеринга сортируемого заголовка
const renderSortableHeader = (column: Column<TransactionLogDataModifyState, unknown>, title: string) => {
  return (
    <Button
      variant="ghost"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      className="h-8 px-2 lg:px-3 hover:bg-slate-200"
    >
      {title}
      <ArrowUpDown className="ml-2 h-4 w-4" />
    </Button>
  );
};

  const allSelected = data.length > 0 && data.every(d => d.isSelected);
  const someSelected = data.some(d => d.isSelected);

  const toggleAll = (checked: boolean) => {
    data.forEach(item => {
      onSelectionChange(item.id, checked);
    });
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
        <div className="flex justify-start items-center pl-2">
          <Checkbox
            checked={(someSelected && !allSelected ? "indeterminate" : allSelected) as any}
            onCheckedChange={(val) => toggleAll(val as boolean)}
          />
        </div>
      ), // Чекбоксы не сортируем
      cell: ({ row }) => {
        return (
          <div className="flex justify-start items-center pl-2">
            <Checkbox
              checked={row.original.isSelected}
              onCheckedChange={(checked) => onSelectionChange(row.original.id, checked as boolean)}
            />
          </div>
        );
      }
    },
    {
      accessorKey: "paymentDate",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[1]),
      cell: ({ row }) => {
        const date = new Date(row.original.paymentDate);
        return renderEditableCell(
          row,
          "paymentDate",
          date.toLocaleDateString('ru-RU')
        );
      },
    },
    {
      accessorKey: "accountId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[2]),
      cell: ({ row }) => {
        const accountInfo = findAccountInfo(row.original.accountId);
        const result = accountInfo ? accountInfo : "—";
        return renderEditableCell(
          row,
          "accountId",
          result
        );
      },
    },
    {
      accessorKey: "ddsDirectoryId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[3]),
      cell: ({ row }) => {
        const ddsInfo = findDDSDirectoryInfo(row.original.ddsDirectoryId);
        return renderEditableCell(
          row,
          "ddsDirectoryId",
          ddsInfo || "—"
        );
      },
    },
    {
      accessorKey: "directionsId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[4]),
      cell: ({ row }) => {
        const directionInfo = findDirectionInfo(row.original.directionsId);
        return renderEditableCell(
          row,
          "directionsId",
          directionInfo || "—"
        );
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
          displayValue = date.toLocaleDateString('ru-RU');
        }
        
        return renderEditableCell(
          row,
          "periodOpu",
          displayValue
        );
      },
    },
    {
      accessorKey: "paymentAmount",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[6]),
      cell: ({ row }) => {
        return renderEditableCell(
          row,
          "paymentAmount",
          formatCurrency(row.original.paymentAmount)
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
          taxInfo !== noDataMessage || taxInfo !== null ? `${taxInfo}` : `${taxInfo}%`
        );
      },
    },
    {
      accessorKey: "contractorsId",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[8]),
      cell: ({ row }) => {
        const contractorInfo = findContractorInfo(String(row.original.contractorsId));
        return renderEditableCell(
          row,
          "contractorsId",
          contractorInfo || "—"
        );
      },
    },
    {
      accessorKey: "whatPayingFor",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[9]),
      cell: ({ row }) => {
        return renderEditableCell(
          row,
          "whatPayingFor",
          row.original.whatPayingFor || "—"
        );
      },
    },
    {
      accessorKey: "comment",
      header: ({ column }) => renderSortableHeader(column, columnsHeaders[10]),
      cell: ({ row }) => {
        return renderEditableCell(
          row,
          "comment",
          row.original.comment || "—"
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting, // Передаем обработчик
    state: {
      sorting, // Передаем стейт
      columnVisibility: {
        id: false,
      },
    },
  });
  if (!isAddingNew && !data.length && !isLoading) {
    return (
      <EmptyState
        title="За выбранный период нет данных"
        description="Попробуйте изменить даты, добавить новую запись через кнопку «Добавить запись» или воспользоваться импортом из Excel."
      />
    );
  }
  return (
    <Table className="text-base table-fill-height">
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <TableHead key={header.id}>
                {header.isPlaceholder
                  ? null
                  : flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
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
            <TableRow className="h-[71px]">
              <TableCell>
                <div className="relative w-full">
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormDate
                    key={`paymentDate-${addedData.paymentDate}`}
                    id="new"
                    field="paymentDate"
                    initialValue={addedData.paymentDate}
                    onSubmit={(_, __, value) => handleAddNewField("paymentDate", value)}
                    onCancel={() => {}}
                    fixMode={true}
                    noAbsolute={true}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormSelect
                    id="new"
                    field="accountId"
                    initialValue={addedData.accountId}
                    onSubmit={(_, __, value) => handleAddNewField("accountId", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[2]}
                    additionalData={additionalData}
                    hasError={formErrors.accountId}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormSelect
                    id="new"
                    field="ddsDirectoryId"
                    initialValue={addedData.ddsDirectoryId}
                    onSubmit={(_, __, value) => handleAddNewField("ddsDirectoryId", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[3]}
                    additionalData={additionalData}
                    hasError={formErrors.ddsDirectoryId}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormSelect
                    id="new"
                    field="directionsId"
                    initialValue={addedData.directionsId}
                    onSubmit={(_, __, value) => handleAddNewField("directionsId", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[4]}
                    additionalData={additionalData}
                    hasError={formErrors.directionsId}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full h-full min-h-[60px]">
                  <div className="flex flex-row gap-2 p-2">
                    <div className="flex items-center gap-2 z-10 relative">
                      <Checkbox
                        id="ignore-period-opu"
                        checked={ignorePeriodOpu}
                        onCheckedChange={handleIgnorePeriodOpuChange}
                        className="size-4 rounded border border-gray-200"
                      />
                    </div>
                    {ignorePeriodOpu ? (
                      <div className="relative">
                        <TransactionLogFormDate
                          key={`periodOpu-${addedData.periodOpu}`}
                          id="new"
                          field="periodOpu"
                          initialValue={addedData.periodOpu}
                          onSubmit={(_, __, value) => handleAddNewField("periodOpu", value)}
                          onCancel={() => {}}
                          fixMode={true}
                          noAbsolute={true}
                        />
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500 italic">Дата не учитывается</span>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormField
                    id="new"
                    field="paymentAmount"
                    initialValue={addedData.paymentAmount}
                    onSubmit={(_, __, value) => handleAddNewField("paymentAmount", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[6]}
                    hasError={formErrors.paymentAmount}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormSelect
                    id="new"
                    field="taxRateId"
                    initialValue={addedData.taxRateId ?? ''}
                    onSubmit={(_, __, value) => handleAddNewField("taxRateId", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[7]}
                    additionalData={additionalData}
                    hasError={formErrors.taxRateId}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormSelect
                    id="new"
                    field="contractorsId"
                    initialValue={addedData.contractorsId ?? ""}
                    onSubmit={(_, __, value) => handleAddNewField("contractorsId", value === "NULL" ? null : value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[8]}
                    additionalData={additionalData}
                    hasError={formErrors.contractorsId}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormField
                    id="new"
                    field="whatPayingFor"
                    initialValue={addedData.whatPayingFor ?? ''}
                    onSubmit={(_, __, value) => handleAddNewField("whatPayingFor", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[9]}
                    hasError={formErrors.whatPayingFor}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="relative w-full">
                  <TransactionLogFormField
                    id="new"
                    field="comment"
                    initialValue={addedData.comment ?? ''}
                    onSubmit={(_, __, value) => handleAddNewField("comment", value)}
                    onCancel={() => {}}
                    placeholder={columnsHeaders[10]}
                  />
                </div>
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleAddSubmit}
                    disabled={!hasUnsavedChanges}
                    className={!hasUnsavedChanges ? 'opacity-50' : ''}
                  >
                    <Check className="h-5 w-5"/>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleAddCancel}
                  >
                    <X className="h-5 w-5"/>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )}
          {data.length ? (
            table.getRowModel().rows.map((row, i) => (
              <TableRow
                key={row.id}
                className={`${i % 2 === 0 ? "bg-slate-50" : "bg-slate-100"} h-[71px] border-y-2 border-white`}
              >
                {row.getVisibleCells().map((cell, ind) => (
                  <TableCell
                    key={cell.id}
                    className={`${ind === 0 ? "rounded-l-xl pl-6" : ""} ${ind === row.getVisibleCells().length - 1 ? "rounded-r-xl" : ""} cursor-pointer`}
                    onDoubleClick={() => {
                      const fieldName = cell.column.id as string;
                      if (fieldName !== "isSelected") {
                        onEdit(row.original.id, fieldName as FieldNames);
                      }
                    }}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : null}
        </TableBody>
      )}
    </Table>
  );
}