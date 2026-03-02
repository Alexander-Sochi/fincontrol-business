"use client";

import React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Upload, Download } from "lucide-react";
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
    <div className="w-full">
      <div className="mb-4 flex justify-end gap-2">
        <Button variant="outline" className="flex items-center gap-2">
          <Upload className="h-4 w-4" />
          Загрузить из Excel
        </Button>
        <Button variant="outline" className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Выгрузить в Excel
        </Button>
      </div>

      <table className="w-full border-collapse border border-gray-200 text-sm">
        <thead>
          <tr className="bg-gray-100">
            <th className="border p-2 text-center ">Выбрать</th>
            <th className="border p-2 text-center">Неделя: начало</th>
            <th className="border p-2 text-center">Неделя: конец</th>
            <th className="border p-2 text-center">Продажи</th>
            <th className="border p-2 text-center">Доход</th>
            <th className="border p-2 text-center">К перечислению</th>
            <th className="border p-2 text-center">Логистика</th>
            <th className="border p-2 text-center">Штрафы</th>
            <th className="border p-2 text-center">Коррекция</th>
            <th className="border p-2 text-center">Удержания</th>
            <th className="border p-2 text-center">Хранение</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.guid}>
              <td className="border p-2 text-center">
                <Checkbox
                  checked={item.isSelected}
                  onCheckedChange={(checked) =>
                    onSelectionChange(item.guid, Boolean(checked))
                  }
                />
              </td>
              <td className="border p-2 text-center">
                {item.weekStartDate
                  ? new Date(item.weekStartDate).toLocaleDateString()
                  : "—"}
              </td>
              <td className="border p-2 text-center">
                {item.weekEndDate
                  ? new Date(item.weekEndDate).toLocaleDateString()
                  : "—"}
              </td>
              <td className="border p-2 text-center">
                {item.retailAmount?.toLocaleString("ru-RU") ?? "—"}
              </td>
              <td className="border p-2 text-center">
                {item.retailPrice?.toLocaleString("ru-RU") ?? "—"}
              </td>
              <td className="border p-2 text-center">
                {item.toTransfer?.toLocaleString("ru-RU") ?? "—"}
              </td>
              <td className="border p-2 text-center">
                {item.logisticWb?.toLocaleString("ru-RU") ?? "—"}
              </td>
              <td className="border p-2 text-center">
                {item.penalties?.toLocaleString("ru-RU") ?? "—"}
              </td>
              <td className="border p-2 text-center">
                {item.correctionOfWbRemuneration?.toLocaleString("ru-RU") ?? "—"}
              </td>
              <td className="border p-2 text-center">
                {item.retention?.toLocaleString("ru-RU") ?? "—"}
              </td>
              <td className="border p-2 text-center">
                {item.paidStorage?.toLocaleString("ru-RU") ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
