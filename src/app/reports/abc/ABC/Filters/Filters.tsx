"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LayoutTemplate, Settings2, Sparkles } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ABC_REPORT_TYPE_OPTIONS,
  FOCUSED_ABC_COLUMNS,
  getABCReportTypeLabel,
} from "@/lib/abcReportConfig";
import { cn } from "@/lib/utils";
import type { FiltersABC } from "@/types/types";

const filterSchema = z.object({
  source: z.enum(["wildberries", "ozon"]).default("wildberries"),
  tax: z
    .string()
    .nullable()
    .refine(
      (value) =>
        !value ||
        (!Number.isNaN(Number(value)) &&
          Number(value) >= 0 &&
          Number(value) <= 100),
      { message: "Укажите значение от 0 до 100" },
    ),
  kpiManager: z
    .string()
    .nullable()
    .refine(
      (value) =>
        !value ||
        (!Number.isNaN(Number(value)) &&
          Number(value) >= 0 &&
          Number(value) <= 100),
      { message: "Укажите значение от 0 до 100" },
    ),
  reportType: z.enum(["Article", "Barcode", "ProductType"]),
  isUnit: z.boolean().optional(),
});

type FilterFormValues = z.infer<typeof filterSchema>;

interface FiltersProps {
  onFiltersChange: (filters: FiltersABC & { isUnit?: boolean }) => void;
  onColumnsChange?: (columns: Record<string, boolean>) => void;
  availableColumns?: Record<string, string>;
  defaultVisibleColumns?: Record<string, boolean>;
}

const STORAGE_KEY = "abc_table_visibility_v2";

const normalizeValue = (value: string | null) => {
  if (!value || !value.trim()) {
    return null;
  }

  return value.trim();
};

const getStoredVisibility = (
  defaultVisibleColumns: Record<string, boolean>,
) => {
  if (typeof window === "undefined") {
    return defaultVisibleColumns;
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);

    if (!rawValue) {
      return defaultVisibleColumns;
    }

    const parsedValue = JSON.parse(rawValue) as Record<string, boolean>;
    return {
      ...defaultVisibleColumns,
      ...parsedValue,
    };
  } catch {
    return defaultVisibleColumns;
  }
};

const buildFocusedVisibility = (allColumns: Record<string, boolean>) =>
  Object.fromEntries(
    Object.keys(allColumns).map((key) => [
      key,
      FOCUSED_ABC_COLUMNS.includes(key as (typeof FOCUSED_ABC_COLUMNS)[number]),
    ]),
  );

export default function Filters({
  onFiltersChange,
  onColumnsChange = () => undefined,
  availableColumns = {},
  defaultVisibleColumns = {},
}: FiltersProps) {
  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      source: "wildberries",
      tax: null,
      kpiManager: null,
      reportType: "Barcode",
      isUnit: false,
    },
  });

  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(
    () => getStoredVisibility(defaultVisibleColumns),
  );

  useEffect(() => {
    onColumnsChange(visibleColumns);

    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(visibleColumns));
    }
  }, [visibleColumns, onColumnsChange]);

  const visibleColumnsCount = useMemo(
    () =>
      Object.values(visibleColumns).filter((value) => value !== false).length,
    [visibleColumns],
  );

  const reportTypeValue = useWatch({
    control: form.control,
    name: "reportType",
  });

  const onSubmit = (values: FilterFormValues) => {
    onFiltersChange({
      tax: normalizeValue(values.tax),
      kpiManager: normalizeValue(values.kpiManager),
      reportType: values.reportType,
      isUnit: values.isUnit ?? false,
      source: values.source,
    });
  };

  const handleReset = () => {
    form.reset({
      source: "wildberries",
      tax: null,
      kpiManager: null,
      reportType: "Barcode",
      isUnit: false,
    });

    onFiltersChange({
      tax: null,
      kpiManager: null,
      reportType: "Barcode",
      isUnit: false,
      source: "wildberries",
    });

    setVisibleColumns(defaultVisibleColumns);
  };

  return (
    <section className="space-y-4 rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_18px_48px_-34px_rgba(15,23,42,0.28)]">
      <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
        <Settings2 className="h-4 w-4" />
        Параметры отчета
      </div>

      <div>
        <h3 className="text-lg font-semibold text-slate-900">
          Настройте срез ABC
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Выберите тип отчета, режим показа и набор столбцов для удобного
          анализа.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={form.control}
              name="source"
              render={({ field }) => (
                <FormItem className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <FormLabel className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Источник данных
                  </FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white text-sm">
                        <SelectValue placeholder="Выберите источник" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="wildberries">Wildberries</SelectItem>
                        <SelectItem value="ozon">Ozon</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormDescription>
                    Выберите маркетплейс, из которого собрать ABC-отчет.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tax"
              render={({ field }) => (
                <FormItem className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <FormLabel className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Налоговая ставка
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="Например: 6"
                      value={field.value ?? ""}
                      onChange={(event) => field.onChange(event.target.value)}
                      className="h-11 rounded-2xl border-slate-200 bg-white"
                    />
                  </FormControl>
                  <FormDescription>
                    Используется для расчета налоговой части ABC-анализа.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="kpiManager"
              render={({ field }) => (
                <FormItem className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <FormLabel className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    KPI менеджера
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="Например: 12"
                      value={field.value ?? ""}
                      onChange={(event) => field.onChange(event.target.value)}
                      className="h-11 rounded-2xl border-slate-200 bg-white"
                    />
                  </FormControl>
                  <FormDescription>
                    Добавьте процент, если хотите учитывать KPI менеджера в
                    расчете.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_380px]">
            <FormField
              control={form.control}
              name="reportType"
              render={({ field }) => (
                <FormItem className="h-full rounded-[24px] border border-slate-200 bg-slate-50/80 p-4 shadow-sm 2xl:min-h-[184px]">
                  <FormLabel className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Тип отчета
                  </FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger className="h-11 rounded-2xl border-slate-200 bg-white text-sm">
                        <SelectValue placeholder="Выберите тип отчета" />
                      </SelectTrigger>
                      <SelectContent>
                        {ABC_REPORT_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormDescription>
                    Сейчас выбран режим:{" "}
                    {getABCReportTypeLabel(reportTypeValue)}.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isUnit"
              render={({ field }) => (
                <FormItem className="flex h-full flex-col gap-4 rounded-[24px] border border-slate-200 bg-[linear-gradient(135deg,rgba(248,250,252,1),rgba(239,246,255,0.92))] p-4 shadow-sm 2xl:min-h-[184px]">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm">
                      <Sparkles className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <FormLabel className="text-sm font-semibold text-slate-900">
                        Поштучный режим
                      </FormLabel>
                      <FormDescription className="mt-1 text-xs leading-5 text-slate-500">
                        Переключает ABC-отчет на поштучный формат отображения
                        данных.
                      </FormDescription>
                    </div>
                  </div>

                  <div className="mt-auto grid gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900">
                        Учитывать поштучную детализацию
                      </div>
                      <div className="mt-1 text-xs leading-5 text-slate-500">
                        Подходит для более детального анализа карточек товара.
                      </div>
                    </div>

                    <Checkbox
                      checked={field.value ?? false}
                      onCheckedChange={(checked) =>
                        field.onChange(Boolean(checked))
                      }
                      className="h-5 w-5 shrink-0 rounded-md"
                    />
                  </div>
                </FormItem>
              )}
            />
          </div>

          {Object.keys(availableColumns).length > 0 ? (
            <div className="rounded-[24px] border border-slate-200 bg-[linear-gradient(180deg,rgba(248,250,252,0.95),rgba(255,255,255,1))] p-4 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                    <LayoutTemplate className="h-4 w-4" />
                    Видимость столбцов
                  </div>
                  <h4 className="mt-3 text-base font-semibold text-slate-900">
                    Настройте состав таблицы
                  </h4>
                  <p className="mt-1 text-sm text-slate-500">
                    Сейчас отображается {visibleColumnsCount} из{" "}
                    {Object.keys(availableColumns).length} столбцов.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-2xl border-slate-200 bg-white"
                    onClick={() =>
                      setVisibleColumns(
                        buildFocusedVisibility(defaultVisibleColumns),
                      )
                    }
                  >
                    Только ключевые
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-2xl border-slate-200 bg-white"
                    onClick={() => setVisibleColumns(defaultVisibleColumns)}
                  >
                    Все столбцы
                  </Button>
                </div>
              </div>

              <div className="mt-4 grid max-h-[280px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3">
                {Object.entries(availableColumns).map(([key, label]) => {
                  const isChecked = visibleColumns[key] !== false;

                  return (
                    <label
                      key={key}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition-colors",
                        isChecked
                          ? "border-blue-200 bg-blue-50/80 text-blue-900"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      <span className="leading-5">{label}</span>
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={(checked) =>
                          setVisibleColumns((previous) => ({
                            ...previous,
                            [key]: Boolean(checked),
                          }))
                        }
                        className="h-4 w-4 rounded-md"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-2xl px-5"
              onClick={handleReset}
            >
              Сбросить
            </Button>
            <Button type="submit" className="rounded-2xl px-5">
              Применить
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}
