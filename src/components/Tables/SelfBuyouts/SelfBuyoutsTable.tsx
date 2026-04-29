import React from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Loader2, Trash2 } from "lucide-react";

import Loader from "@/components/LoaderForTables/Loader";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatSelfPurchaseDate,
  formatSelfPurchaseNumber,
} from "@/lib/selfPurchase";
import type { SelfPurchase } from "@/types/selfPurchase";

interface SelfBuyoutsTableProps {
  data: SelfPurchase[];
  isLoading: boolean;
  handleDelete: (srId: string) => void;
  deletingSrIds?: ReadonlySet<string>;
}

type SelfBuyoutsTableMeta = {
  deletingSrIds: ReadonlySet<string>;
  handleDelete: (srId: string) => void;
};

const columns: ColumnDef<SelfPurchase>[] = [
  {
    accessorKey: "srId",
    header: "ID заказа",
  },
  {
    accessorKey: "barcode",
    header: "Баркод",
  },
  {
    accessorKey: "articleWb",
    header: "Артикул WB",
  },
  {
    accessorKey: "sellersArticle",
    header: "Артикул поставщика",
  },
  {
    accessorKey: "size",
    header: "Размер",
  },
  {
    accessorKey: "category",
    header: "Категория",
  },
  {
    accessorKey: "saleDt",
    header: "Дата продажи",
    cell: ({ row }) => formatSelfPurchaseDate(row.original.saleDt),
  },
  {
    accessorKey: "reportDate",
    header: "Дата отчета",
    cell: ({ row }) => formatSelfPurchaseDate(row.original.reportDate),
  },
  {
    accessorKey: "priceWithSPP",
    header: "Цена с СПП",
    cell: ({ row }) => formatSelfPurchaseNumber(row.original.priceWithSPP),
  },
  {
    accessorKey: "priceBeforeSPP",
    header: "Цена до СПП",
    cell: ({ row }) => formatSelfPurchaseNumber(row.original.priceBeforeSPP),
  },
  {
    accessorKey: "toTransfer",
    header: "К перечислению",
    cell: ({ row }) => formatSelfPurchaseNumber(row.original.toTransfer),
  },
  {
    accessorKey: "costPrice",
    header: "Себестоимость",
    cell: ({ row }) => formatSelfPurchaseNumber(row.original.costPrice),
  },
  {
    accessorKey: "acquiring",
    header: "Эквайринг",
    cell: ({ row }) => formatSelfPurchaseNumber(row.original.acquiring),
  },
  {
    accessorKey: "commissionWb",
    header: "Комиссия WB",
    cell: ({ row }) =>
      formatSelfPurchaseNumber(row.original.commissionWb, { fixedTwo: true }),
  },
  {
    accessorKey: "logisticWb",
    header: "Логистика WB",
    cell: ({ row }) => formatSelfPurchaseNumber(row.original.logisticWb),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row, table }) => {
      const meta = table.options.meta as SelfBuyoutsTableMeta;
      const srId = row.original.srId;
      const isDeleting = srId ? meta.deletingSrIds.has(srId) : false;

      return (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={!srId || isDeleting}
          onClick={() => {
            if (srId) {
              meta.handleDelete(srId);
            }
          }}
          className="text-slate-700 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isDeleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </Button>
      );
    },
  },
];

export const SelfBuyoutsTable: React.FC<SelfBuyoutsTableProps> = ({
  data,
  isLoading,
  handleDelete,
  deletingSrIds = new Set<string>(),
}) => {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    meta: {
      deletingSrIds,
      handleDelete,
    },
  });

  return (
    <Table className="table-fill-height table-natural-width text-sm">
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <TableHead
                key={header.id}
                className={header.id === "actions" ? "min-w-[72px] text-right" : ""}
              >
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

      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={columns.length} className="h-24 text-center">
              <Loader />
            </TableCell>
          </TableRow>
        ) : table.getRowModel().rows?.length ? (
          table.getRowModel().rows.map((row, index) => (
            <TableRow
              key={row.id}
              data-state={row.getIsSelected() && "selected"}
              className={`h-[52px] ${index % 2 === 0 ? "bg-white" : "bg-slate-50/70"}`}
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={cell.column.id === "actions" ? "text-right" : ""}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={columns.length} className="h-24 text-center">
              Данные отсутствуют
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
};
