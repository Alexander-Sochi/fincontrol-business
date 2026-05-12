"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { Download, PackageSearch, Search, Sheet, Upload } from "lucide-react";
import { toast } from "sonner";

import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import EmptyState from "@/components/EmptyState/EmptyState";
import { SelfBuyoutsTable } from "@/components/Tables/SelfBuyouts/SelfBuyoutsTable";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  deleteSelfPurchase,
  exportSelfPurchasesToExcel,
  fetchAllSelfPurchases,
  fetchSelfPurchaseBySrId,
  importSelfPurchaseExcel,
} from "@/lib/selfPurchase";
import type { SelfPurchase } from "@/types/selfPurchase";

function hasExcelExtension(fileName: string) {
  const normalizedFileName = fileName.toLowerCase();
  return normalizedFileName.endsWith(".xlsx") || normalizedFileName.endsWith(".xls");
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message.trim()
    ? error.message.trim()
    : fallback;
}

export default function SelfPurchaseScreen() {
  const [rows, setRows] = useState<SelfPurchase[]>([]);
  const [orderId, setOrderId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [deletingSrIds, setDeletingSrIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadRows = useCallback(async () => {
    setIsLoading(true);

    try {
      const nextRows = await fetchAllSelfPurchases();
      setRows(nextRows);
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Не удалось загрузить список самовыкупов."),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const deletingSrIdsSet = useMemo(
    () => new Set(deletingSrIds),
    [deletingSrIds],
  );

  const handleSearch = useCallback(async () => {
    const normalizedOrderId = orderId.trim();

    if (!normalizedOrderId) {
      toast.error("Введите ID заказа.");
      return;
    }

    setIsSearching(true);

    try {
      const nextItem = await fetchSelfPurchaseBySrId(normalizedOrderId);

      if (!nextItem) {
        toast.error("Заказ с таким ID не найден.");
        return;
      }

      let isDuplicate = false;

      setRows((currentRows) => {
        isDuplicate = currentRows.some((item) => item.guid === nextItem.guid);

        return isDuplicate ? currentRows : [nextItem, ...currentRows];
      });

      if (isDuplicate) {
        toast.warning("Этот заказ уже есть в таблице.");
        return;
      }

      setOrderId("");
      toast.success("Запись добавлена в таблицу самовыкупов.");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Не удалось найти запись по указанному ID заказа."),
      );
    } finally {
      setIsSearching(false);
    }
  }, [orderId]);

  const handleDelete = useCallback(
    async (srId: string) => {
      const normalizedSrId = srId.trim();

      if (!normalizedSrId || deletingSrIds.length > 0) {
        return;
      }

      let previousRows: SelfPurchase[] = [];

      setDeletingSrIds([normalizedSrId]);
      setRows((currentRows) => {
        previousRows = currentRows;
        return currentRows.filter((item) => item.srId !== normalizedSrId);
      });

      try {
        await deleteSelfPurchase(normalizedSrId);
        toast.success("Запись удалена.");
      } catch (error) {
        setRows(previousRows);
        toast.error(
          getErrorMessage(error, "Не удалось удалить запись о самовыкупе."),
        );
      } finally {
        setDeletingSrIds([]);
      }
    },
    [deletingSrIds.length],
  );

  const handleExportClick = useCallback(async () => {
    if (!rows.length) {
      toast.warning("Нет данных для экспорта.");
      return;
    }

    try {
      await exportSelfPurchasesToExcel(rows);
      toast.success("Файл Excel подготовлен.");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Не удалось подготовить файл для экспорта."),
      );
    }
  }, [rows]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];

      if (!file) {
        return;
      }

      if (!hasExcelExtension(file.name)) {
        toast.warning("Выберите файл Excel в формате .xlsx или .xls.");
        event.target.value = "";
        return;
      }

      setIsImporting(true);

      try {
        await importSelfPurchaseExcel(file);
        toast.success("Файл импортирован. Список обновлен.");
        await loadRows();
      } catch (error) {
        toast.error(
          getErrorMessage(error, "Не удалось загрузить Excel с самовыкупами."),
        );
      } finally {
        setIsImporting(false);
        event.target.value = "";
      }
    },
    [loadRows],
  );

  const handleOrderIdKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Enter") {
        return;
      }

      event.preventDefault();
      void handleSearch();
    },
    [handleSearch],
  );

  return (
    <>
      <div className="space-y-4">
        <section className="overflow-hidden rounded-[24px] border border-slate-200/70 bg-white shadow-[0_30px_90px_-40px_rgba(15,23,42,0.35)]">
          <div className="bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-5 py-5 md:px-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
                  <Sheet className="h-4 w-4" />
                  Внесение данных
                </div>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 md:text-[2rem]">
                  Самовыкупы
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Загружайте текущий список, добавляйте записи по ID заказа и
                  работайте с импортом или экспортом Excel в одном окне.
                </p>
              </div>

              <InstructionsButton href="/knowledge-base/data-input" />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <HeaderPill
                label={`Записей в таблице: ${rows.length}`}
                tone={rows.length > 0 ? "blue" : "slate"}
              />
              <HeaderPill
                label={
                  isLoading
                    ? "Список загружается"
                    : rows.length > 0
                      ? "Список готов к работе"
                      : "Пока нет записей"
                }
                tone={isLoading ? "amber" : rows.length > 0 ? "emerald" : "slate"}
              />
              <HeaderPill label="Импорт: .xlsx, .xls" tone="blue" />
            </div>
          </div>
        </section>

        <Card className="overflow-hidden rounded-[24px] border border-slate-200/70 bg-white/95 shadow-[0_28px_80px_-36px_rgba(15,23,42,0.28)]">
          <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-4 py-4">
            <div className="flex flex-col gap-4 min-[1366px]:flex-row min-[1366px]:items-end min-[1366px]:justify-between">
              <div className="w-full max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-sm">
                  <PackageSearch className="h-4 w-4 text-blue-600" />
                  Поиск и управление
                </div>
                <div className="mt-3">
                  <label
                    htmlFor="self-purchase-order-id"
                    className="text-sm font-semibold text-slate-900"
                  >
                    ID заказа
                  </label>
                  <p className="mt-1 text-sm text-slate-500">
                    Найденная запись добавится в начало таблицы. Дубли по guid не
                    добавляются.
                  </p>
                </div>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="self-purchase-order-id"
                    value={orderId}
                    onChange={(event) => setOrderId(event.target.value)}
                    onKeyDown={handleOrderIdKeyDown}
                    placeholder="Введите ID заказа"
                    className="h-11 rounded-2xl border-slate-200 bg-white"
                  />

                  <Button
                    type="button"
                    onClick={() => {
                      void handleSearch();
                    }}
                    disabled={isSearching}
                    className="h-11 rounded-2xl px-5 text-sm font-medium shadow-sm"
                  >
                    <Search className="mr-2 h-4 w-4" />
                    {isSearching ? "Добавляем..." : "Добавить в таблицу"}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-2xl px-4 text-sm font-medium shadow-sm"
                  onClick={handleExportClick}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Экспорт в Excel
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-2xl px-4 text-sm font-medium shadow-sm"
                  onClick={handleImportClick}
                  disabled={isImporting}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {isImporting ? "Импортируем..." : "Импорт из Excel"}
                </Button>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-50 to-white p-2.5">
            {rows.length > 0 || isLoading ? (
              <div className="rounded-[22px] border border-slate-200/80 bg-white/90 p-1.5 shadow-[0_18px_45px_-34px_rgba(15,23,42,0.25)]">
                <SelfBuyoutsTable
                  data={rows}
                  isLoading={isLoading}
                  deletingSrIds={deletingSrIdsSet}
                  handleDelete={(srId) => {
                    void handleDelete(srId);
                  }}
                />
              </div>
            ) : (
              <EmptyState
                title="Список самовыкупов пуст"
                description="Добавьте заказ по ID или импортируйте Excel, чтобы заполнить таблицу."
                height="h-[320px]"
              />
            )}
          </div>
        </Card>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={handleFileChange}
        className="hidden"
      />
    </>
  );
}

function HeaderPill({
  label,
  tone = "slate",
}: {
  label: string;
  tone?: "slate" | "blue" | "amber" | "emerald";
}) {
  const tones = {
    slate: "border-slate-200 bg-white text-slate-700",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  }[tone];

  return (
    <div
      className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-medium shadow-sm ${tones}`}
    >
      {label}
    </div>
  );
}
