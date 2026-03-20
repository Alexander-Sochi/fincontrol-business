"use client";

import React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Download, Upload } from "lucide-react";
import { WbBackendWeeklyReport } from "@/types/types";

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

      <div className="overflow-x-auto rounded-[24px] border border-gray-200 bg-white shadow-sm">
        <table className="w-full min-w-[1100px] border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-gray-100">
              <th className="whitespace-nowrap border p-2 text-center">Выбрать</th>
              <th className="whitespace-nowrap border p-2 text-center">Неделя: начало</th>
              <th className="whitespace-nowrap border p-2 text-center">Неделя: конец</th>
              <th className="whitespace-nowrap border p-2 text-center">Продажи</th>
              <th className="whitespace-nowrap border p-2 text-center">Доход</th>
              <th className="whitespace-nowrap border p-2 text-center">К перечислению</th>
              <th className="whitespace-nowrap border p-2 text-center">Логистика</th>
              <th className="whitespace-nowrap border p-2 text-center">Штрафы</th>
              <th className="whitespace-nowrap border p-2 text-center">Коррекция</th>
              <th className="whitespace-nowrap border p-2 text-center">Удержания</th>
              <th className="whitespace-nowrap border p-2 text-center">Хранение</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.guid} className="even:bg-slate-50/60">
                <td className="border p-2 text-center">
                  <Checkbox
                    checked={item.isSelected}
                    onCheckedChange={(checked) =>
                      onSelectionChange(item.guid, Boolean(checked))
                    }
                  />
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.weekStartDate
                    ? new Date(item.weekStartDate).toLocaleDateString()
                    : "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.weekEndDate
                    ? new Date(item.weekEndDate).toLocaleDateString()
                    : "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.retailAmount?.toLocaleString("ru-RU") ?? "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.retailPrice?.toLocaleString("ru-RU") ?? "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.toTransfer?.toLocaleString("ru-RU") ?? "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.logisticWb?.toLocaleString("ru-RU") ?? "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.penalties?.toLocaleString("ru-RU") ?? "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.correctionOfWbRemuneration?.toLocaleString("ru-RU") ?? "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.retention?.toLocaleString("ru-RU") ?? "—"}
                </td>
                <td className="whitespace-nowrap border p-2 text-center">
                  {item.paidStorage?.toLocaleString("ru-RU") ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}