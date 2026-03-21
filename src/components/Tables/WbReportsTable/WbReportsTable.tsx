"use client";

import React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Download, Upload } from "lucide-react";
import { WbBackendWeeklyReport } from "@/types/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface WbReportsTableProps {
  data: (WbBackendWeeklyReport & { isSelected: boolean })[];
  isLoading: boolean;
  onDelete: (guid: string) => void;
  onAddNew: (data: Partial<WbBackendWeeklyReport>) => void;
  onCancelAdd: () => void;
  isAddingNew: boolean;
  onSelectionChange: (guid: string, selected: boolean) => void;
}

export default function WbReportsTable({
  data,
  isLoading,
  onSelectionChange,
}: WbReportsTableProps) {
  if (isLoading) return <div>Загрузка данных...</div>;

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" className="flex w-full items-center gap-2 sm:w-auto">
          <Upload className="h-4 w-4" />
          Загрузить из Excel
        </Button>
        <Button variant="outline" className="flex w-full items-center gap-2 sm:w-auto">
          <Download className="h-4 w-4" />
          Выгрузить в Excel
        </Button>
      </div>

      <div className="rounded-[24px] border border-gray-200 bg-white shadow-sm">
        <Table className="min-w-[1100px] border-collapse text-xs sm:text-sm">
          <TableHeader>
            <TableRow className="bg-gray-100 hover:bg-gray-100">
              <TableHead className="border p-2 text-center">Выбрать</TableHead>
              <TableHead className="border p-2 text-center">Неделя: начало</TableHead>
              <TableHead className="border p-2 text-center">Неделя: конец</TableHead>
              <TableHead className="border p-2 text-center">Продажи</TableHead>
              <TableHead className="border p-2 text-center">Доход</TableHead>
              <TableHead className="border p-2 text-center">К перечислению</TableHead>
              <TableHead className="border p-2 text-center">Логистика</TableHead>
              <TableHead className="border p-2 text-center">Штрафы</TableHead>
              <TableHead className="border p-2 text-center">Коррекция</TableHead>
              <TableHead className="border p-2 text-center">Удержания</TableHead>
              <TableHead className="border p-2 text-center">Хранение</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => (
              <TableRow key={item.guid} className="even:bg-slate-50/60 hover:bg-slate-50/60">
                <TableCell className="border p-2 text-center">
                  <Checkbox
                    checked={item.isSelected}
                    onCheckedChange={(checked) =>
                      onSelectionChange(item.guid, Boolean(checked))
                    }
                  />
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.weekStartDate
                    ? new Date(item.weekStartDate).toLocaleDateString()
                    : "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.weekEndDate
                    ? new Date(item.weekEndDate).toLocaleDateString()
                    : "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.retailAmount?.toLocaleString("ru-RU") ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.retailPrice?.toLocaleString("ru-RU") ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.toTransfer?.toLocaleString("ru-RU") ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.logisticWb?.toLocaleString("ru-RU") ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.penalties?.toLocaleString("ru-RU") ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.correctionOfWbRemuneration?.toLocaleString("ru-RU") ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.retention?.toLocaleString("ru-RU") ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap border p-2 text-center">
                  {item.paidStorage?.toLocaleString("ru-RU") ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
