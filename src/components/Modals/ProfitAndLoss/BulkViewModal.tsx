"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LogisticReport } from "@/types/types";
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
import { Badge } from "@/components/ui/badge";

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  dateLogistics: string;
  data: LogisticReport[];
}

export default function BulkEditModal({
  isOpen,
  onClose,
  dateLogistics,
  data,
}: BulkEditModalProps) {
  const columns: ColumnDef<LogisticReport>[] = [
    {
      accessorKey: "bonusTypeName",
      header: "Наименование",
      cell: ({ row }) => (
        <span className="text-slate-800 font-medium">
          {row.original.bonusTypeName}
        </span>
      ),
    },
    {
      accessorKey: "deliveryRub",
      header: "Сумма",
      cell: ({ row }) => (
        <span className="tabular-nums font-medium text-slate-800">
          {formatCurrency(row.original.deliveryRub)}
        </span>
      ),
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
      <DialogContent className="max-w-4xl p-0 overflow-hidden rounded-2xl shadow-2xl">
        {/* ===== HEADER ===== */}
        <DialogHeader className="relative px-8 py-6 bg-gradient-to-br from-slate-50 via-white to-slate-100 border-b">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.08),_transparent_60%)]" />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <div>
              <DialogTitle className="text-2xl font-semibold tracking-tight text-slate-900">
                Детализация логистики
              </DialogTitle>
              <p className="mt-2 text-sm text-slate-500">
                Логистика за {dateLogistics}
              </p>
            </div>

            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
              {data.length} записей
            </Badge>
          </div>
        </DialogHeader>

        {/* ===== CONTENT ===== */}
        <div className="px-8 py-6 max-h-[70vh] overflow-y-auto bg-slate-50/40">
          <div className="rounded-2xl bg-white border shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow
                    key={headerGroup.id}
                    className="bg-slate-50 border-b"
                  >
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="px-6 py-4 text-sm font-semibold text-slate-600"
                      >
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
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      className="border-b last:border-0 hover:bg-slate-50 transition-colors"
                    >
                      {row.getVisibleCells().map((cell, ind) => (
                        <TableCell
                          key={cell.id}
                          className={`px-6 py-5 text-sm ${
                            ind === 0 ? "w-[70%]" : "text-right"
                          }`}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="py-16 text-center text-slate-400"
                    >
                      Нет данных за выбранный период
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* ===== FOOTER ===== */}
        <div className="px-8 py-4 border-t bg-white">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Финансовая аналитика</span>
            <span>Данные обновлены автоматически</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
