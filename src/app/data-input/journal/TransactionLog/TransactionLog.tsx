"use client";

import TransactionLogTable from "@/components/Tables/TransactionLog/TransactionLogTable";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  TransactionLogData,
  TransactionLogDataModifyState,
  AdditionalDataTransaction
} from "@/types/types";
import {
  fetchTransactionData,
  fetchAdditionalDataTransactions,
  sendTransactionData,
  fetchTransactionDataWithDate,
  importTransactionExcel
} from "@/lib/transaction";
import { Card } from "@/components/ui/card";
import Filters from "../TransactionLog/Filters/Filters";
import { Button } from "@/components/ui/button";
import BulkEditModal from "@/components/Modals/TransactionLog/BulkEditModal";
import { toast } from "sonner";
import DateRangeFilter from "@/components/DateRange/DateRangeFilter";
import AccordionFilters from "@/components/AccordionFilters/AccordionFilters";
import {
  Popover,
  PopoverTrigger,
  PopoverContent
} from "@/components/ui/popover";
import { Paperclip } from "lucide-react";
import * as XLSX from "xlsx";

export enum statusData {
  unchanged = "unchanged",
  added = "added",
  edited = "edited",
  deleted = "deleted"
}

export default function TransactionLog() {
  const [data, setData] = useState<TransactionLogDataModifyState[]>([]);
  const [additionalData, setAdditionalData] =
    useState<Partial<AdditionalDataTransaction>>({});
  const [dateRange, setDateRange] = useState<{
    dateFrom: Date | null;
    dateTo: Date | null;
  }>({ dateFrom: null, dateTo: null });
  const [isLoading, setLoading] = useState(true);
  const [isChanged, setChanged] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const selectedIds = data.filter(d => d.isSelected).map(d => d.id);
  const selectedCount = selectedIds.length;

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const resultData =
          dateRange.dateFrom && dateRange.dateTo
            ? await fetchTransactionDataWithDate(
                dateRange.dateFrom,
                dateRange.dateTo
              )
            : await fetchTransactionData();

        setData(
          resultData.map((t: TransactionLogData) => ({
            ...t,
            isEditing: false,
            isSelected: false,
            status: statusData.unchanged
          }))
        );

        setAdditionalData(await fetchAdditionalDataTransactions());
      } catch {
        toast.error("Не удалось загрузить данные");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dateRange]);

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await importTransactionExcel(file);
      const refreshed = await fetchTransactionData();

      setData(
        refreshed.map((t: TransactionLogData) => ({
          ...t,
          isEditing: false,
          isSelected: false,
          status: statusData.unchanged
        }))
      );

      setChanged(false);
    } catch {
      toast.error("Ошибка импорта Excel");
    } finally {
      e.target.value = "";
    }
  };

  const getFilteredData = () =>
    data
      .filter(item => !item.isDeleted)
      .sort(
        (a, b) =>
          new Date(a.paymentDate).getTime() -
          new Date(b.paymentDate).getTime()
      );

  const exportToExcel = () => {
    const cleanData = getFilteredData().map(
      ({ ...rest }) => rest
    );

    const worksheet = XLSX.utils.json_to_sheet(cleanData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "TransactionLog");
    XLSX.writeFile(workbook, "transaction-log.xlsx");
  };

  const handleSubmit = async () => {
  try {
    setLoading(true);
    const result = await sendTransactionData(data, setData);

    if (result === "error") {
      toast.error("Ошибка сохранения");
      setChanged(true);
    } else {
      toast.success("Данные сохранены");
      setChanged(false);
    }
  } finally {
    setLoading(false);
  }
};
const handleAddNew = (newItem: Partial<TransactionLogDataModifyState>) => {
  const tempId = crypto.randomUUID();

  setData(prev => [
    {
      id: tempId,
      ...newItem,
      isDeleted: false,
      isEditing: false,
      isSelected: false,
      status: statusData.added, 
    } as TransactionLogDataModifyState,
    ...prev,
  ]);

  setChanged(true);

};

const handleBulkDelete = async () => {
  if (!selectedIds.length) return;

  try {
    setLoading(true);

    const res = await fetch("/api/transaction", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(selectedIds),
    });

    if (!res.ok) {
      throw new Error("Ошибка удаления");
    }

    // убираем удалённые строки из state
    setData(prev => prev.filter(item => !item.isSelected));

    toast.success(`Удалено записей: ${selectedIds.length}`);
  } catch {
    toast.error("Не удалось удалить записи");
  } finally {
    setLoading(false);
  }
};


  const handleAcceptChange = useCallback((id: string, key: string, value: string | number | null) => {
    setData(prev =>
      prev.map(item =>
        item.id === id
          ? { ...item, [key]: value, status: item.status === statusData.unchanged ? statusData.edited : item.status }
          : item
      )
    );
    setEditingId(null);
    setEditingField(null);
    setChanged(true);
  }, []);

  const handleCancelChange = useCallback(() => {
    setEditingId(null);
    setEditingField(null);
  }, []);

  const handleEditRow = useCallback((id: string, field: string) => {
    setEditingId(id);
    setEditingField(field);
  }, []);

  return (
    <>
      <AccordionFilters>
        <DateRangeFilter
          onDateRangeChange={(dateFrom, dateTo) =>
            setDateRange({ dateFrom, dateTo })
          }
        />
        <div className="mt-3">
          <Filters
            additionalData={additionalData}
            onFiltersChange={() => undefined}
          />
        </div>
      </AccordionFilters>

      <Card className="mt-5 rounded-3xl bg-white p-4">
        <div className="mb-5 flex flex-wrap justify-between gap-4">
          <div className="flex gap-2 sm:flex-row flex-col">
            <Button
              className="h-12 rounded-3xl px-8 text-base"
              onClick={() => setIsAddingNew(true)}
            >
              Добавить запись
            </Button>

            <Button
              variant="secondary"
              className="h-12 rounded-3xl px-8 text-base text-white"
              onClick={() => setIsBulkEditOpen(true)}
              disabled={!data.some(item => item.isSelected)}
            >
              Групповое редактирование
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="h-12 w-12 rounded-2xl">
                  <Paperclip className="h-5 w-5" />
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-48 space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={handleImportClick}
                >
                  Импорт Excel
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={exportToExcel}
                  disabled={!getFilteredData().length}
                >
                  Экспорт Excel
                </Button>
              </PopoverContent>
            </Popover>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

        <div className="flex gap-2">
          {selectedCount > 0 && (
            <Button
              variant="destructive"
              className="h-12 rounded-3xl px-6 text-base"
              onClick={handleBulkDelete}
            >
              Удалить {selectedCount}
            </Button>
          )}

          <Button
            variant="outline"
            className="h-12 rounded-3xl px-8 text-base"
            style={{ backgroundColor: "#22C55E", color: "white" }}
            disabled={!isChanged}
            onClick={handleSubmit}
          >
            Сохранить
          </Button>
        </div>

          
        </div>

        <TransactionLogTable
          data={getFilteredData()}
          additionalData={additionalData}
          isLoading={isLoading}
          editingId={editingId}
          editingField={editingField as any}
          onEdit={handleEditRow}
          onAcceptChange={handleAcceptChange}
          onCancelChange={handleCancelChange}
          isAddingNew={isAddingNew}
          onAddNew={handleAddNew}
          onCancelAdd={() => setIsAddingNew(false)}
          onSelectionChange={(id, selected) =>
            setData(prev =>
              prev.map(item =>
                item.id === id
                  ? { ...item, isSelected: selected }
                  : item
              )
            )
          }
        />
      </Card>

      <BulkEditModal
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        onSave={() => {
          /* TODO: реализовать сохранение массового редактирования */
        }}
        additionalData={additionalData}
      />
    </>
  );
}
