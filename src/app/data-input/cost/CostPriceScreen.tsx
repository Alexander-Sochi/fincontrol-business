"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  AlertCircle,
  Download,
  Filter,
  Layers3,
  PackageSearch,
  Sheet,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import DateRangeFilter from "@/components/DateRange/DateRangeFilter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  deleteCostPriceItems,
  exportCostPriceRowsToExcel,
  fetchCostPriceData,
  fetchCostPriceDataByDateRange,
  importCostPriceExcel,
  updateCostPriceItems,
} from "@/lib/costPrice";
import { formatCurrency } from "@/lib/utils";
import {
  EMPTY_COST_PRICE_FILTERS,
  type CostPriceDateRange,
  type CostPriceFilters,
  type CostPriceRow,
} from "@/types/costPrice";

import BulkEditCostPriceDialog from "./components/BulkEditCostPriceDialog";
import CostPriceFiltersForm from "./components/CostPriceFiltersForm";
import CostPriceTable from "./components/CostPriceTable";

const periodFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function normalizeSearchText(value: string | number | null | undefined) {
  return String(value ?? "")
    .toLocaleLowerCase("ru-RU")
    .replace(/\s+/g, " ")
    .trim();
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function formatPeriodLabel(range: CostPriceDateRange) {
  if (!range.dateFrom || !range.dateTo) {
    return "За весь период";
  }

  return periodFormatter.formatRange(range.dateFrom, range.dateTo);
}

function getCountLabel(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return one;
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few;
  }

  return many;
}

function hasExcelExtension(fileName: string) {
  const normalizedName = fileName.toLowerCase();
  return normalizedName.endsWith(".xlsx") || normalizedName.endsWith(".xls");
}

export default function CostPriceScreen() {
  const [rows, setRows] = useState<CostPriceRow[]>([]);
  const [filters, setFilters] = useState<CostPriceFilters>(
    EMPTY_COST_PRICE_FILTERS,
  );
  const [appliedRange, setAppliedRange] = useState<CostPriceDateRange>({
    dateFrom: null,
    dateTo: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [editingGuid, setEditingGuid] = useState<string | null>(null);
  const [savingGuid, setSavingGuid] = useState<string | null>(null);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [isBulkSaving, setIsBulkSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clearInlineEditing = useCallback(() => {
    setEditingGuid(null);
    setRows((previousRows) =>
      previousRows.map((row) =>
        row.isEditing ? { ...row, isEditing: false } : row,
      ),
    );
  }, []);

  const clearSelection = useCallback(() => {
    setRows((previousRows) =>
      previousRows.map((row) =>
        row.isSelected ? { ...row, isSelected: false } : row,
      ),
    );
  }, []);

  const loadRows = useCallback(async (range: CostPriceDateRange) => {
    setIsLoading(true);

    try {
      const nextRows =
        range.dateFrom && range.dateTo
          ? await fetchCostPriceDataByDateRange(range.dateFrom, range.dateTo)
          : await fetchCostPriceData();

      setRows(nextRows);
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось загрузить себестоимость."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRows(appliedRange);
  }, [appliedRange, loadRows]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (row.isDeleted) {
        return false;
      }

      if (
        filters.barcode &&
        !normalizeSearchText(row.barcode).includes(
          normalizeSearchText(filters.barcode),
        )
      ) {
        return false;
      }

      if (
        filters.wbArticle &&
        !normalizeSearchText(row.wbArticle).includes(
          normalizeSearchText(filters.wbArticle),
        )
      ) {
        return false;
      }

      if (
        filters.size &&
        !normalizeSearchText(row.size).includes(normalizeSearchText(filters.size))
      ) {
        return false;
      }

      if (
        filters.sellersArticle &&
        !normalizeSearchText(row.sellersArticle).includes(
          normalizeSearchText(filters.sellersArticle),
        )
      ) {
        return false;
      }

      if (
        filters.brandName &&
        !normalizeSearchText(row.brandName).includes(
          normalizeSearchText(filters.brandName),
        )
      ) {
        return false;
      }

      return true;
    });
  }, [filters, rows]);

  const selectedCount = useMemo(
    () => rows.filter((row) => row.isSelected && !row.isDeleted).length,
    [rows],
  );

  const notFilledCount = useMemo(
    () => filteredRows.filter((row) => row.costPriceAmount == null).length,
    [filteredRows],
  );

  const averageCost = useMemo(() => {
    const filledRows = filteredRows.filter(
      (row): row is CostPriceRow & { costPriceAmount: number } =>
        typeof row.costPriceAmount === "number",
    );

    if (!filledRows.length) {
      return "";
    }

    const total = filledRows.reduce(
      (sum, row) => sum + row.costPriceAmount,
      0,
    );

    return formatCurrency(total / filledRows.length);
  }, [filteredRows]);

  const periodLabel = useMemo(() => formatPeriodLabel(appliedRange), [appliedRange]);

  const activeFilterPills = useMemo(() => {
    const pills: string[] = [];

    if (filters.barcode) {
      pills.push(`Баркод: ${filters.barcode}`);
    }

    if (filters.wbArticle) {
      pills.push(`Артикул WB: ${filters.wbArticle}`);
    }

    if (filters.size) {
      pills.push(`Размер: ${filters.size}`);
    }

    if (filters.sellersArticle) {
      pills.push(`Артикул: ${filters.sellersArticle}`);
    }

    if (filters.brandName) {
      pills.push(`Бренд: ${filters.brandName}`);
    }

    return pills;
  }, [filters]);

  const handleApplyFilters = useCallback(
    (nextFilters: CostPriceFilters) => {
      clearSelection();
      setFilters(nextFilters);
    },
    [clearSelection],
  );

  const handleResetFilters = useCallback(() => {
    clearSelection();
    setFilters({ ...EMPTY_COST_PRICE_FILTERS });
  }, [clearSelection]);

  const handleDateRangeChange = useCallback(
    (dateFrom: Date | null, dateTo: Date | null) => {
      if (!dateFrom && !dateTo) {
        clearInlineEditing();
        setAppliedRange({ dateFrom: null, dateTo: null });
        return;
      }

      if (dateFrom && dateTo) {
        clearInlineEditing();
        setAppliedRange({ dateFrom, dateTo });
        return;
      }

      toast.warning("Выберите обе даты периода.");
    },
    [clearInlineEditing],
  );

  const handleSelectionChange = useCallback(
    (guid: string, selected: boolean) => {
      setRows((previousRows) =>
        previousRows.map((row) =>
          row.guid === guid ? { ...row, isSelected: selected } : row,
        ),
      );
    },
    [],
  );

  const handleStartEdit = useCallback((guid: string) => {
    setEditingGuid(guid);
    setRows((previousRows) =>
      previousRows.map((row) => ({
        ...row,
        isEditing: row.guid === guid,
      })),
    );
  }, []);

  const handleCommitEdit = useCallback(
    async (guid: string, costPriceAmount: number) => {
      const targetRow = rows.find((row) => row.guid === guid);

      if (!targetRow) {
        clearInlineEditing();
        return true;
      }

      setSavingGuid(guid);

      try {
        await updateCostPriceItems([
          {
            guid,
            costPriceAmount,
            isDeleted: targetRow.isDeleted,
          },
        ]);

        setRows((previousRows) =>
          previousRows.map((row) =>
            row.guid === guid
              ? {
                  ...row,
                  costPriceAmount,
                  isEditing: false,
                  status: "unchanged",
                }
              : row.isEditing
                ? { ...row, isEditing: false }
                : row,
          ),
        );

        setEditingGuid(null);
        return true;
      } catch (error) {
        toast.error(
          getErrorMessage(error, "Не удалось сохранить себестоимость."),
        );
        return false;
      } finally {
        setSavingGuid(null);
      }
    },
    [clearInlineEditing, rows],
  );

  const handleBulkSave = useCallback(
    async (costPriceAmount: number) => {
      const selectedRows = rows.filter((row) => row.isSelected && !row.isDeleted);

      if (!selectedRows.length) {
        toast.warning("Выберите позиции для изменения.");
        return;
      }

      setIsBulkSaving(true);

      try {
        await updateCostPriceItems(
          selectedRows.map((row) => ({
            guid: row.guid,
            costPriceAmount,
            isDeleted: row.isDeleted,
          })),
        );

        setRows((previousRows) =>
          previousRows.map((row) =>
            row.isSelected && !row.isDeleted
              ? {
                  ...row,
                  costPriceAmount,
                  isSelected: false,
                  status: "unchanged",
                }
              : row,
          ),
        );

        setIsBulkDialogOpen(false);
        toast.success("Себестоимость обновлена для выбранных позиций.");
      } catch (error) {
        toast.error(
          getErrorMessage(error, "Не удалось обновить выбранные позиции."),
        );
      } finally {
        setIsBulkSaving(false);
      }
    },
    [rows],
  );

  const handleBulkDelete = useCallback(async () => {
    const selectedGuids = rows
      .filter((row) => row.isSelected && !row.isDeleted)
      .map((row) => row.guid);

    if (!selectedGuids.length) {
      toast.warning("Выберите позиции для удаления.");
      return;
    }

    setIsDeleting(true);

    try {
      await deleteCostPriceItems(selectedGuids);

      setRows((previousRows) =>
        previousRows.map((row) =>
          selectedGuids.includes(row.guid)
            ? {
                ...row,
                isDeleted: true,
                isSelected: false,
                isEditing: false,
                status: "deleted",
              }
            : row,
        ),
      );

      setEditingGuid((currentGuid) =>
        currentGuid && selectedGuids.includes(currentGuid) ? null : currentGuid,
      );

      toast.success(
        `Удалено ${selectedGuids.length} ${getCountLabel(
          selectedGuids.length,
          "позиция",
          "позиции",
          "позиций",
        )}.`,
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Не удалось удалить выбранные позиции."),
      );
    } finally {
      setIsDeleting(false);
    }
  }, [rows]);

  const handleDeleteSingle = useCallback(
    async (guid: string) => {
      setIsDeleting(true);

      try {
        await deleteCostPriceItems([guid]);

        setRows((previousRows) =>
          previousRows.map((row) =>
            row.guid === guid
              ? {
                  ...row,
                  isDeleted: true,
                  isSelected: false,
                  isEditing: false,
                  status: "deleted",
                }
              : row,
          ),
        );

        setEditingGuid((currentGuid) => (currentGuid === guid ? null : currentGuid));
        toast.success("Позиция удалена.");
      } catch (error) {
        toast.error(getErrorMessage(error, "Не удалось удалить позицию."));
      } finally {
        setIsDeleting(false);
      }
    },
    [],
  );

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
        await importCostPriceExcel(file);
        toast.success("Файл загружен. Таблица обновлена.");
        await loadRows(appliedRange);
      } catch (error) {
        toast.error(getErrorMessage(error, "Не удалось загрузить Excel."));
      } finally {
        setIsImporting(false);
        event.target.value = "";
      }
    },
    [appliedRange, loadRows],
  );

  const handleExportClick = useCallback(async () => {
    if (!filteredRows.length) {
      toast.warning("Нет данных для экспорта.");
      return;
    }

    try {
      await exportCostPriceRowsToExcel(filteredRows);
      toast.success("Файл Excel подготовлен.");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Не удалось подготовить файл для экспорта."),
      );
    }
  }, [filteredRows]);

  return (
    <>
      <div className="space-y-4">
        <section className="overflow-hidden rounded-[24px] border border-slate-200/70 bg-white shadow-[0_30px_90px_-40px_rgba(15,23,42,0.35)]">
          <div className="bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-5 py-5 md:px-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
                  <Sheet className="h-4 w-4" />
                  Внесение данных
                </div>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 md:text-[2rem]">
                  Себестоимость
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Проверьте поставки, заполните стоимость и загрузите Excel в
                  одном окне. Все действия доступны сразу на странице.
                </p>
              </div>

              <InstructionsButton href="/knowledge-base/data-input" />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <HeaderPill label={`Период: ${periodLabel}`} />
              <HeaderPill
                label={
                  activeFilterPills.length
                    ? `Активных фильтров: ${activeFilterPills.length}`
                    : "Фильтры не заданы"
                }
                tone={activeFilterPills.length ? "blue" : "slate"}
              />
              <HeaderPill
                label={
                  notFilledCount > 0
                    ? `Без значения: ${notFilledCount}`
                    : "Все позиции заполнены"
                }
                tone={notFilledCount > 0 ? "amber" : "emerald"}
              />
            </div>
          </div>

          <div className="grid gap-3 border-t border-slate-200 bg-slate-50/80 p-3 md:grid-cols-2 min-[1450px]:grid-cols-4">
            <SummaryCard
              icon={<PackageSearch className="h-5 w-5" />}
              title="В выборке"
              value={String(filteredRows.length)}
              description="Позиции после фильтрации"
              tone="slate"
            />
            <SummaryCard
              icon={<Layers3 className="h-5 w-5" />}
              title="Выбрано"
              value={String(selectedCount)}
              description="Позиции для групповых действий"
              tone={selectedCount > 0 ? "blue" : "slate"}
            />
            <SummaryCard
              icon={<AlertCircle className="h-5 w-5" />}
              title="Незаполнено"
              value={String(notFilledCount)}
              description="Нужно указать себестоимость"
              tone={notFilledCount > 0 ? "amber" : "emerald"}
            />
            <SummaryCard
              icon={<Sheet className="h-5 w-5" />}
              title="Средняя себестоимость"
              value={averageCost || "—"}
              description="По текущей выборке"
              tone="blue"
            />
          </div>
        </section>

        <Card className="overflow-hidden rounded-[24px] border border-slate-200/70 bg-white/95 shadow-[0_28px_80px_-36px_rgba(15,23,42,0.28)]">
          <div className="border-b border-slate-200/70 px-3 py-2">
            <Accordion
              type="single"
              collapsible
              defaultValue="filters"
              className="w-full"
            >
              <AccordionItem value="filters" className="border-none">
                <AccordionTrigger className="rounded-2xl px-2 py-2 text-left hover:no-underline">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                      <Filter className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Фильтры и период
                      </div>
                      <div className="text-xs text-slate-500">
                        Быстрый выбор периода и поиск по ключевым полям
                      </div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-1 pb-2">
                  <div className="rounded-[22px] bg-slate-50/80 p-3">
                    <DateRangeFilter onDateRangeChange={handleDateRangeChange} />
                    <div className="mt-4">
                      <CostPriceFiltersForm
                        value={filters}
                        onApply={handleApplyFilters}
                        onReset={handleResetFilters}
                      />
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>

          <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_42%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-4 py-4">
            <div className="flex flex-col gap-4 min-[1450px]:flex-row min-[1450px]:items-end min-[1450px]:justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-sm">
                  <Sheet className="h-4 w-4 text-blue-600" />
                  Рабочая таблица
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Поставки и стоимость
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Нажмите на ячейку со стоимостью, чтобы быстро внести или
                    исправить значение.
                  </p>
                </div>

                {activeFilterPills.length ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeFilterPills.map((pill) => (
                      <span
                        key={pill}
                        className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm"
                      >
                        {pill}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap min-[1450px]:w-auto min-[1450px]:justify-end">
                <Button
                  variant="secondary"
                  className="h-10 w-full rounded-2xl px-4 text-sm font-medium shadow-sm sm:w-auto"
                  onClick={() => setIsBulkDialogOpen(true)}
                  disabled={selectedCount === 0}
                >
                  <Layers3 className="mr-2 h-4 w-4" />
                  Групповое редактирование
                </Button>

                <Button
                  variant="outline"
                  className="h-10 w-full rounded-2xl px-4 text-sm font-medium shadow-sm sm:w-auto"
                  onClick={handleImportClick}
                  disabled={isImporting}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {isImporting ? "Загружаем..." : "Импорт из Excel"}
                </Button>

                <Button
                  variant="outline"
                  className="h-10 w-full rounded-2xl px-4 text-sm font-medium shadow-sm sm:w-auto"
                  onClick={handleExportClick}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Экспорт в Excel
                </Button>

                {selectedCount > 0 ? (
                  <Button
                    variant="destructive"
                    className="h-10 w-full rounded-2xl px-4 text-sm font-medium shadow-sm sm:w-auto"
                    onClick={() => {
                      void handleBulkDelete();
                    }}
                    disabled={isDeleting}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    {isDeleting ? "Удаляем..." : "Удалить выбранное"}
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-50 to-white p-2.5">
            <div className="rounded-[22px] border border-slate-200/80 bg-white/90 p-1.5 shadow-[0_18px_45px_-34px_rgba(15,23,42,0.25)]">
              <CostPriceTable
                data={filteredRows}
                isLoading={isLoading}
                editingGuid={editingGuid}
                savingGuid={savingGuid}
                onSelectionChange={handleSelectionChange}
                onStartEdit={handleStartEdit}
                onCancelEdit={clearInlineEditing}
                onCommitEdit={handleCommitEdit}
                onDelete={(guid) => {
                  void handleDeleteSingle(guid);
                }}
              />
            </div>
          </div>
        </Card>
      </div>

      <BulkEditCostPriceDialog
        open={isBulkDialogOpen}
        selectedCount={selectedCount}
        isSaving={isBulkSaving}
        onClose={() => setIsBulkDialogOpen(false)}
        onSave={handleBulkSave}
      />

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

function SummaryCard({
  icon,
  title,
  value,
  description,
  tone,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  description: string;
  tone: "slate" | "blue" | "amber" | "emerald";
}) {
  const palette = {
    slate: {
      wrap: "border-slate-200 bg-white text-slate-900",
      icon: "bg-slate-100 text-slate-700",
      text: "text-slate-500",
    },
    blue: {
      wrap: "border-blue-200 bg-blue-50/80 text-blue-950",
      icon: "bg-blue-100 text-blue-700",
      text: "text-blue-700",
    },
    amber: {
      wrap: "border-amber-200 bg-amber-50/80 text-amber-950",
      icon: "bg-amber-100 text-amber-700",
      text: "text-amber-700",
    },
    emerald: {
      wrap: "border-emerald-200 bg-emerald-50/80 text-emerald-950",
      icon: "bg-emerald-100 text-emerald-700",
      text: "text-emerald-700",
    },
  }[tone];

  return (
    <div
      className={`rounded-[18px] border p-4 shadow-[0_18px_40px_-32px_rgba(15,23,42,0.25)] ${palette.wrap}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className={`text-[11px] font-medium ${palette.text}`}>{title}</div>
          <div className="mt-1 text-xl font-semibold tracking-tight">{value}</div>
          <div className="mt-1 text-xs text-slate-500">{description}</div>
        </div>
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-2xl ${palette.icon}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
