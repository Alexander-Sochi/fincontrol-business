"use client";

import React from "react";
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
  TableRow,
} from "@/components/ui/table";

export default function SimpleTable({
  data,
  columnsHeaders,
}: {
  data: Record<string, string | number | React.ReactNode>[];
  columnsHeaders?: string[];
}) {
  const columns: ColumnDef<Record<string, string | number | React.ReactNode>>[] =
    data.length
      ? Object.keys(data[0]).map((key: string, i: number) => {
          return {
            accessorKey: key,
            header: columnsHeaders ? columnsHeaders[i] : "",
            cell: ({ row }) => {
              const value = row.original[key];
              return typeof value === "object" && React.isValidElement(value)
                ? value
                : String(value);
            },
          };
        })
      : [];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
   <Table className="w-full text-xs sm:text-sm">
  <TableBody>
    {data.length ? (
      table.getRowModel().rows.map((row) => (
        <TableRow
          key={row.id}
          className="group transition-colors hover:bg-slate-50"
        >
          {row.getVisibleCells().map((cell, ind) => (
            <TableCell
              key={cell.id}
              className={`py-4 ${
                ind === 0
                  ? "font-medium text-slate-700"
                  : "text-right text-slate-900"
              }`}
            >
              {flexRender(
                cell.column.columnDef.cell,
                cell.getContext(),
              )}
            </TableCell>
          ))}
        </TableRow>
      ))
    ) : (
      <TableRow>
        <TableCell colSpan={columns.length} className="py-6 text-center text-slate-400">
          Нет данных
        </TableCell>
      </TableRow>
    )}
  </TableBody>
</Table>

  );
}
