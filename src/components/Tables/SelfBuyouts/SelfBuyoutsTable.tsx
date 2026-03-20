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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Loader from "@/components/LoaderForTables/Loader";
import { SelfPurchase } from "@/types/types";
import { Trash2 } from "lucide-react"; 
import { Button } from "@/components/ui/button"; 
interface SelfBuyoutsTableProps {
  data: SelfPurchase[];
  isLoading: boolean;
  handleDelete: (srId: string) => void; 
}
const columns: ColumnDef<SelfPurchase>[] = [
  {
    accessorKey: "srId",
    header: "SrId",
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
    cell: ({ getValue }) => {
      const val = getValue<string>();
      return val ? new Date(val).toLocaleDateString("ru-RU") : "—";
    },
  },
  {
    accessorKey: "reportDate",
    header: "Дата отчёта",
    cell: ({ getValue }) => {
      const val = getValue<string>();
      return val ? new Date(val).toLocaleDateString("ru-RU") : "—";
    },
  },
  {
    accessorKey: "priceWithSPP",
    header: "Цена с СПП",
  },
  {
    accessorKey: "priceBeforeSPP",
    header: "Цена до СПП",
  },
  {
    accessorKey: "toTransfer",
    header: "К перечислению",
  },
  {
    accessorKey: "costPrice",
    header: "Себестоимость",
  },
  {
    accessorKey: "acquiring",
    header: "Эквайринг",
  },
   {
    accessorKey: "commissionWb",
    header: "Комиссия WB",
     cell: ({ getValue }) => {
    const val = getValue<number | string>();
    const num = typeof val === "string" ? parseFloat(val) : val;
    return num ? num.toFixed(2) : "—";
  },
  },
  {
    accessorKey: "logisticWb",
    header: "Логистика WB",
  },
{
  id: "actions",
  header: "",
  cell: ({ row, table }) => {
    const { handleDelete } = table.options.meta as {
      handleDelete: (srId: string) => void;
    };
    const srId = row.original.srId;
    return (
      <Button
        variant="ghost"
        size="icon"
        disabled={!srId}
        onClick={() => {
          if (srId) {
            handleDelete(srId);
          }
        }}
         className="text-gray-900 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Trash2 className="h-5 w-5" />
      </Button>
    );
  },
},
];
export const SelfBuyoutsTable: React.FC<SelfBuyoutsTableProps> = ({
  data,
  isLoading,
  handleDelete,
}) => {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    meta: {
      handleDelete,
    },
  });

  return (
    <Table className="table-fill-height text-sm sm:text-base">
      <TableHeader>
        {table.getHeaderGroups().map(headerGroup => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map(header => (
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

      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={columns.length} className="h-24 text-center">
              <Loader />
            </TableCell>
          </TableRow>
        ) : table.getRowModel().rows?.length ? (
          table.getRowModel().rows.map((row, i) => (
            <TableRow
              key={row.id}
              data-state={row.getIsSelected() && "selected"}
              className={`${i % 2 === 0 ? "bg-slate-50" : "bg-slate-100"} h-[50px]`}
            >
              {row.getVisibleCells().map(cell => (
                <TableCell key={cell.id}>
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