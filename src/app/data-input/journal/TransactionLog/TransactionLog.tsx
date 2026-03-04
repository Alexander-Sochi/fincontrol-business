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
  importTransactionExcel,
  importTransactionTxt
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
import * as XLSX from "xlsx";

export enum statusData {
  unchanged = "unchanged",
  added = "added",
  edited = "edited",
  deleted = "deleted"
}
// import {
//   Paperclip,
//   FileSpreadsheet,
//   FileText,

// } from "lucide-react";
import {
  Plus,
  FileSpreadsheet,
  FileText,
  Trash2,
  Save,
  Layers,
  Paperclip
} from "lucide-react";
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
  const txtFileInputRef = useRef<HTMLInputElement>(null);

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

  const handleTxtImportClick = () => txtFileInputRef.current?.click();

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

  const handleTxtFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      await importTransactionTxt(file as File);
      const refreshed = await fetchTransactionData();

      setData(
        refreshed.map((t: TransactionLogData) => ({
          ...t,
          isEditing: false,
          isSelected: false,
          status: statusData.unchanged,
        }))
      );

      toast.success("TXT импортирован и данные обновлены");
      setChanged(false);
    } catch (err) {
      toast.error("Ошибка импорта TXT");
    } finally {
      setLoading(false);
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
        <div className="mb-6 flex flex-wrap justify-between gap-4">
          {/* ЛЕВАЯ ГРУППА */}
          <div className="flex flex-wrap gap-3">

            {/* Добавить запись */}
            <Button
              className="h-12 rounded-2xl px-6 text-sm font-medium shadow-sm"
              onClick={() => setIsAddingNew(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Добавить запись
            </Button>

            {/* Групповое редактирование */}
            <Button
              variant="secondary"
              className="h-12 rounded-2xl px-6 text-sm font-medium shadow-sm"
              onClick={() => setIsBulkEditOpen(true)}
              disabled={!data.some(item => item.isSelected)}
            >
              <Layers className="mr-2 h-4 w-4" />
              Групповое редактирование
            </Button>

            {/* Интеграции */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="h-12 rounded-2xl px-6 text-sm font-medium shadow-sm"
                >
                  <Paperclip className="mr-2 h-4 w-4" />
                  Импорт / Экспорт
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-64 space-y-3 rounded-2xl p-4">

                {/* Импорт 1С */}
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 h-14 rounded-xl border-dashed"
                  onClick={handleTxtImportClick}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100">
                    <FileText className="h-4 w-4 text-blue-600" />
                  </div>

                  <div className="flex flex-col items-start text-left">
                    <span className="text-sm font-semibold">
                      Импорт выписки 1С
                    </span>
                    <span className="text-xs text-muted-foreground">
                      TXT файл банковской выписки
                    </span>
                  </div>
                </Button>

                {/* Импорт Excel */}
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 h-12 rounded-xl"
                  onClick={handleImportClick}
                >
                  <FileSpreadsheet className="h-4 w-4 text-green-600" />
                  Импорт Excel
                </Button>

                {/* Экспорт Excel */}
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 h-12 rounded-xl"
                  onClick={exportToExcel}
                  disabled={!getFilteredData().length}
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Экспорт Excel
                </Button>
              </PopoverContent>
            </Popover>
          </div>

          {/* ПРАВАЯ ГРУППА */}
          <div className="flex flex-wrap gap-3">

            {/* Удаление */}
            {selectedCount > 0 && (
              <Button
                variant="destructive"
                className="h-12 rounded-2xl px-6 text-sm font-medium shadow-sm"
                onClick={handleBulkDelete}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Удалить ({selectedCount})
              </Button>
            )}

            {/* Сохранить */}
            <Button
              disabled={!isChanged}
              onClick={handleSubmit}
              className="h-12 rounded-2xl px-8 text-sm font-semibold shadow-md"
            >
              <Save className="mr-2 h-4 w-4" />
              Сохранить изменения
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
      {/* Hidden file inputs for imports */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
      <input
        ref={txtFileInputRef}
        type="file"
        accept=".txt,text/plain"
        onChange={handleTxtFileChange}
        style={{ display: "none" }}
      />
    </>
  );
}
