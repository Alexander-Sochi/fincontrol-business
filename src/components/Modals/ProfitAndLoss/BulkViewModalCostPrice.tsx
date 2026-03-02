"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  ColumnDef,
} from "@tanstack/react-table";
import { formatCurrency } from "@/lib/utils";

interface CostModalProps {
  isOpen: boolean;
  onClose: () => void;
  dateLogistics: string;
  data: { bonusTypeName: string; costRub: number }[];
}

export default function BulkViewModalCostPrice({
  isOpen,
  onClose,
  dateLogistics,
  data,
}: CostModalProps) {
  const columnsHeaders = ["Наименование", "Себестоимость"];

  const columns: ColumnDef<{ bonusTypeName: string; costRub: number }>[] = [
    {
      accessorKey: "bonusTypeName",
      header: columnsHeaders[0],
      cell: ({ row }) => row.original.bonusTypeName,
    },
    {
      accessorKey: "costRub",
      header: columnsHeaders[1],
      enableSorting: false,
      cell: ({ row }) => {
        const value = row.original.costRub;
        const color =
          value > 0
            ? "text-green-500"
            : value < 0
            ? "text-red-500"
            : "text-gray-900";
        return <span className={color}>{formatCurrency(value)}</span>;
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-[600px] overflow-y-auto rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-medium sm:text-2xl">
            Детализация себестоимости по типам компенсации
          </DialogTitle>
          <DialogDescription>
            Себестоимость за {dateLogistics}
          </DialogDescription>
        </DialogHeader>

        <Table className="text-base">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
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
              <TableRow>
                <TableCell colSpan={columns.length} className="text-center">
                  Нет данных
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}
