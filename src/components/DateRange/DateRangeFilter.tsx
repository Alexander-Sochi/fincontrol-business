"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import DatePicker from "@/components/DatePicker/DatePicker";
import { Form, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

// =========================================================
// Схема валидации
// =========================================================

const dateRangeSchema = z
  .object({
    dateFrom: z.date().nullable(),
    dateTo: z.date().nullable(),
  })
  .refine(
    (data) => {
      if (data.dateFrom && data.dateTo) {
        return data.dateFrom <= data.dateTo;
      }
      return true;
    },
    {
      message: "Дата начала должна быть меньше или равна дате окончания",
      path: ["dateFrom"],
    }
  );

type DateRangeFormValues = z.infer<typeof dateRangeSchema>;

interface DateRangeFilterProps {
  onDateRangeChange: (dateFrom: Date | null, dateTo: Date | null) => void;
}

// =========================================================
// Компонент
// =========================================================

export default function DateRangeFilter({
  onDateRangeChange,
}: DateRangeFilterProps) {
  const form = useForm<DateRangeFormValues>({
    resolver: zodResolver(dateRangeSchema),
    mode: "onChange",
    defaultValues: {
      dateFrom: null,
      dateTo: null,
    },
  });

  const [activePreset, setActivePreset] = useState<string | null>(null);

  // =========================================================
  // Общий setter диапазона
  // =========================================================

  const setRange = (from: Date, to: Date, presetKey?: string) => {
    form.setValue("dateFrom", from);
    form.setValue("dateTo", to);
    onDateRangeChange(from, to);
    setActivePreset(presetKey ?? null);
  };

  // =========================================================
  // Пресеты
  // =========================================================

  const daysAgo = (d: number, key: string) => {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - d);
    setRange(from, to, key);
  };

  const thisMonth = () => {
    const now = new Date();
    setRange(new Date(now.getFullYear(), now.getMonth(), 1), now, "thisMonth");
  };

  const lastMonth = () => {
    const now = new Date();
    setRange(
      new Date(now.getFullYear(), now.getMonth() - 1, 1),
      new Date(now.getFullYear(), now.getMonth(), 0),
      "lastMonth"
    );
  };

  const getQuarter = (date: Date) => Math.floor(date.getMonth() / 3);

  const thisQuarter = () => {
    const now = new Date();
    const q = getQuarter(now);
    setRange(new Date(now.getFullYear(), q * 3, 1), now, "thisQuarter");
  };

  const lastQuarter = () => {
    const now = new Date();
    let q = getQuarter(now) - 1;
    let year = now.getFullYear();

    if (q < 0) {
      q = 3;
      year--;
    }

    setRange(
      new Date(year, q * 3, 1),
      new Date(year, q * 3 + 3, 0),
      "lastQuarter"
    );
  };

  const thisYear = () => {
    const now = new Date();
    setRange(new Date(now.getFullYear(), 0, 1), now, "thisYear");
  };

  const lastYear = () => {
    const year = new Date().getFullYear() - 1;
    setRange(
      new Date(year, 0, 1),
      new Date(year, 11, 31),
      "lastYear"
    );
  };

  // =========================================================

  const handleClear = () => {
    form.reset();
    onDateRangeChange(null, null);
    setActivePreset(null);
  };

  const onSubmit = (data: DateRangeFormValues) => {
    onDateRangeChange(data.dateFrom, data.dateTo);
    setActivePreset(null);
  };

  const hasError =
    !!form.formState.errors.dateFrom ||
    !!form.formState.errors.dateTo;

  // =========================================================
  // Стили кнопок пресетов
  // =========================================================

  const presetBtn = (key: string) =>
    `rounded-3xl h-9 px-4 border transition
     ${
       activePreset === key
         ? "bg-[#1f75ff] border-[#1f75ff] text-white"
         : "bg-white border-[#d0d5dd] text-[#344054] hover:bg-[#f2f4f7]"
     }`;

  // =========================================================

  return (
    <div className="p-4 rounded-lg">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          {/* Даты */}
          <div className="flex flex-wrap gap-3 items-end">
            <FormField
              control={form.control}
              name="dateFrom"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel className="text-gray-500">C</FormLabel>
                  <DatePicker
                    field={{
                      ...field,
                      onChange: (date) => {
                        field.onChange(date);
                        setActivePreset(null);
                      },
                    }}
                  />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dateTo"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel className="text-gray-500">По</FormLabel>
                  <DatePicker
                    field={{
                      ...field,
                      onChange: (date) => {
                        field.onChange(date);
                        setActivePreset(null);
                      },
                    }}
                  />
                </FormItem>
              )}
            />

            <Button type="submit" className="h-10 rounded-3xl px-6" disabled={hasError}>
              Применить
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-3xl px-6"
              onClick={handleClear}
            >
              Сбросить
            </Button>
          </div>

          {/* Пресеты */}
          <div className="flex flex-wrap gap-2">
            <Button type="button" className={presetBtn("7d")} onClick={() => daysAgo(7, "7d")}>
              За неделю
            </Button>
            <Button type="button" className={presetBtn("30d")} onClick={() => daysAgo(30, "30d")}>
              За месяц
            </Button>
            <Button type="button" className={presetBtn("90d")} onClick={() => daysAgo(90, "90d")}>
              За 3 месяца
            </Button>
            <Button type="button" className={presetBtn("thisMonth")} onClick={thisMonth}>
              Этот месяц
            </Button>
            <Button type="button" className={presetBtn("lastMonth")} onClick={lastMonth}>
              Прошлый месяц
            </Button>
            <Button type="button" className={presetBtn("thisQuarter")} onClick={thisQuarter}>
              Этот квартал
            </Button>
            <Button type="button" className={presetBtn("lastQuarter")} onClick={lastQuarter}>
              Прошлый квартал
            </Button>
            <Button type="button" className={presetBtn("thisYear")} onClick={thisYear}>
              Этот год
            </Button>
            <Button type="button" className={presetBtn("lastYear")} onClick={lastYear}>
              Прошлый год
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
