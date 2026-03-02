"use client";
import EmptyState from "@/components/EmptyState/EmptyState";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  SortingState,
  getSortedRowModel,
  Row,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import Loader from "@/components/LoaderForTables/Loader";
import { Checkbox } from "@/components/ui/checkbox";
import { CostPriceItemModifyState, CostPriceFieldNames } from "@/types/types";
import { CostPriceFormField } from "@/components/Forms/CostPrice/CostPriceForms";
import { formatCurrency } from "@/lib/utils";
import { Trash } from "lucide-react";

interface DataTableProps {
  data: CostPriceItemModifyState[];
  onRowSelectionChange: (guid: string, selected: boolean) => void;
  isLoading?: boolean;
  editingId: string | null;
  editingField: CostPriceFieldNames | null;
  onEdit: (guid: string, field: CostPriceFieldNames) => void;
  onAcceptChange: (guid: string, field: CostPriceFieldNames, value: number) => void;
  onCancelChange: () => void;
  onDelete?: (guid: string) => void;
}

export function CostPriceTable({
  data,
  onRowSelectionChange,
  isLoading = false,
  editingId,
  editingField,
  onEdit,
  onAcceptChange,
  onCancelChange,
  onDelete,
}: DataTableProps) {
 const [sorting, setSorting] = useState<SortingState>([
  { id: "costPriceAmount", desc: true }, // сортировка по возрастанию
]);

  const [selectAll, setSelectAll] = useState(false);

  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    data.forEach((item) => onRowSelectionChange(item.guid, checked));
  };

  useEffect(() => {
    const allSelected = data.length > 0 && data.every((item) => item.isSelected);
    setSelectAll(allSelected);
  }, [data]);

  const renderEditableCell = (
    row: Row<CostPriceItemModifyState>,
    field: CostPriceFieldNames,
    content: React.ReactNode
  ) => {
    const isEditing = editingId === row.original.guid && editingField === field;

    if (isEditing) {
      return (
        <div className="relative w-full">
          <CostPriceFormField
            guid={row.original.guid}
            field={field}
            initialValue={row.original[field] as number}
            onSubmit={(id, value) => {
              const numericValue =
                typeof value === "string" ? parseFloat(value) : value;
              if (!isNaN(numericValue)) {
                onAcceptChange(id, field, numericValue);
              }
            }}
            onCancel={onCancelChange}
            placeholder={`Введите ${field}`}
          />
        </div>
      );
    }

    return (
      <div
        className="w-full h-full cursor-pointer"
        onClick={() => onEdit(row.original.guid, field)}
      >
        {content}
      </div>
    );
  };

  const columns: ColumnDef<CostPriceItemModifyState>[] = [
    {
      id: "select",
      header: () => (
        <div className="flex justify-start items-center pl-2">
          <Checkbox
            checked={selectAll}
            onCheckedChange={(checked) => handleSelectAll(checked as boolean)}
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex justify-start items-center pl-2">
          <Checkbox
            checked={row.original.isSelected}
            onCheckedChange={(checked) =>
              onRowSelectionChange(row.original.guid, checked as boolean)
            }
          />
        </div>
      ),
    },
    {
      accessorKey: "deliveryDate",
      header: "Дата поставки",
    },
    {
      accessorKey: "barcode",
      header: "Баркод",
    },
    {
      accessorKey: "wbArticle",
      header: "Артикул WB",
    },
    {
      accessorKey: "brandName",
      header: "Бренд",
    },
    {
      accessorKey: "sellersArticle",
      header: "Артикул",
    },
    {
      accessorKey: "size",
      header: "Размер",
    },
    {
      accessorKey: "subjectName",
      header: "Наименование товара",
    },
    {
      accessorKey: "deliveryNumber",
      header: "№ Поставки",
    },
    {
      accessorKey: "costPriceAmount",
      header: () => (
        <div className="cursor-pointer select-none">
          Себестоимость
        </div>
      ),
      cell: ({ row }) => {
        const value = row.getValue("costPriceAmount");
        return renderEditableCell(
          row,
          "costPriceAmount",
          value !== null && value !== undefined ? (
            formatCurrency(value as number)
          ) : (
            <span className="text-red-400">Введите данные</span>
          )
        );
      },
      enableSorting: true,
    },
    {
      id: "actions",
      header: "",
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
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(), // обязательная строка для сортировки
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  });

if (!isLoading && data.length === 0) {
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
              <TableHead
                key={header.id}
                onClick={header.column.getToggleSortingHandler?.()}
                className={header.column.getCanSort() ? "cursor-pointer select-none" : ""}
              >
                {flexRender(header.column.columnDef.header, header.getContext())}
                {header.column.getIsSorted() === "asc" && " 🔼"}
                {header.column.getIsSorted() === "desc" && " 🔽"}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={columns.length} className="text-center">
              <Loader />
            </TableCell>
          </TableRow>
        ) : (
          table.getRowModel().rows.map((row, i) => (
            <TableRow
               key={row.id}
              className={`h-[71px] border-y-2 border-white ${
                !row.original.isSelected
                  ? (i % 2 === 0 ? "bg-slate-50" : "bg-slate-100")
                  : ""
              }`}
              style={row.original.isSelected ? { backgroundColor: "rgb(209 219 239)" } : undefined}
            >
              {row.getVisibleCells().map((cell, ind) => (
                <TableCell
                  key={cell.id}
                  className={`${
                    ind === 0 ? "rounded-l-xl pl-6" : ""
                  } ${ind === row.getVisibleCells().length - 1 ? "rounded-r-xl" : ""}`}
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
