"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const dateRangeSchema = z.object({
  dateFrom: z.string().nullable(),
  dateTo: z.string().nullable(),
});

type DateRangeFormValues = z.infer<typeof dateRangeSchema>;

interface DateRangeFilterProps {
  onDateRangeChange: (dateFrom: Date | null, dateTo: Date | null) => void;
  compactControls?: boolean;
}

const generateMonths = (startYear = 2022) => {
  const now = new Date();
  const months: { value: string; label: string }[] = [];

  let year = now.getFullYear();
  let month = now.getMonth();

  while (year >= startYear) {
    months.push({
      value: `${year}-${String(month + 1).padStart(2, "0")}`,
      label: new Date(year, month).toLocaleString("ru-RU", {
        month: "long",
        year: "numeric",
      }),
    });

    month -= 1;
    if (month < 0) {
      month = 11;
      year -= 1;
    }
  }

  return months;
};

const MONTHS = generateMonths();

const parseYmToDateRange = (ym: string) => {
  const [year, month] = ym.split("-").map(Number);

  return {
    from: new Date(year, month - 1, 1, 0, 0, 0, 0),
    to: new Date(year, month, 0, 23, 59, 59, 999),
  };
};

const dateToYm = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

export default function DateRangeFilter({
  onDateRangeChange,
  compactControls = false,
}: DateRangeFilterProps) {
  const form = useForm<DateRangeFormValues>({
    resolver: zodResolver(dateRangeSchema),
    defaultValues: {
      dateFrom: null,
      dateTo: null,
    },
  });

  const { handleSubmit, reset, setValue } = form;
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const detectPreset = (from: Date, to: Date) => {
    const now = new Date();

    const isSameMonth =
      from.getFullYear() === to.getFullYear() &&
      from.getMonth() === to.getMonth();

    if (
      isSameMonth &&
      from.getFullYear() === now.getFullYear() &&
      from.getMonth() === now.getMonth()
    ) {
      return "thisMonth";
    }

    const diffMonths =
      (now.getFullYear() - from.getFullYear()) * 12 +
      (now.getMonth() - from.getMonth());

    if (diffMonths === 1) return "1m";
    if (diffMonths === 3) return "3m";
    if (diffMonths === 6) return "6m";
    if (diffMonths === 12) return "12m";

    if (from.getFullYear() === now.getFullYear() && from.getMonth() === 0) {
      return "yearStart";
    }

    return null;
  };

  const setFromTodayMonths = (months: number, key: string) => {
    const to = new Date();
    const from = new Date();
    from.setMonth(from.getMonth() - months);

    setValue("dateFrom", dateToYm(from));
    setValue("dateTo", dateToYm(to));
    onDateRangeChange(from, to);
    setActivePreset(key);
  };

  const setThisMonth = () => {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const to = new Date();

    setValue("dateFrom", dateToYm(from));
    setValue("dateTo", dateToYm(to));
    onDateRangeChange(from, to);
    setActivePreset("thisMonth");
  };

  const setFromYearStart = () => {
    const now = new Date();
    const from = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    const to = new Date();

    setValue("dateFrom", dateToYm(from));
    setValue("dateTo", dateToYm(to));
    onDateRangeChange(from, to);
    setActivePreset("yearStart");
  };

  const setAllTime = () => {
    reset({ dateFrom: null, dateTo: null });
    onDateRangeChange(null, null);
    setActivePreset("allTime");
  };

  const onSubmit = (data: DateRangeFormValues) => {
    if (!data.dateFrom || !data.dateTo) {
      return;
    }

    const { from } = parseYmToDateRange(data.dateFrom);
    const to = parseYmToDateRange(data.dateTo).to;

    onDateRangeChange(from, to);
    setActivePreset(detectPreset(from, to));
  };

  const presetButtonClass = (key: string) =>
    `h-[34px] rounded-xl border px-3 text-[12px] transition ${
      activePreset === key
        ? "border-[#1f75ff] bg-[#1f75ff] text-white"
        : "border-[#d0d5dd] bg-white text-[#344054] hover:bg-[#f2f4f7]"
    }`;

  const controlsClassName = compactControls
    ? "flex flex-wrap items-end gap-2"
    : "flex flex-col gap-2.5 xl:flex-row xl:flex-wrap xl:items-end";

  const fieldClassName = compactControls
    ? "flex w-full flex-col sm:w-[208px] sm:flex-none"
    : "flex w-full min-w-0 flex-col xl:min-w-[180px] xl:flex-1";

  const triggerClassName = compactControls
    ? "h-10 w-full rounded-xl border-slate-200 bg-white text-[12px] shadow-sm focus:ring-2 focus:ring-blue-500"
    : "h-10 w-full rounded-xl border-slate-200 bg-white text-[12px] shadow-sm focus:ring-2 focus:ring-blue-500 xl:w-[210px] 2xl:w-[230px]";

  const submitButtonClassName = compactControls
    ? "h-10 shrink-0 self-end rounded-xl px-4 text-[12px]"
    : "h-10 w-full rounded-xl px-4 text-[12px] xl:w-auto";

  return (
    <div className="rounded-2xl p-2">
      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
          <div className={controlsClassName}>
            <FormField
              control={form.control}
              name="dateFrom"
              render={({ field }) => (
                <FormItem className={fieldClassName}>
                  <FormLabel className="text-[12px] font-medium text-slate-500">
                    С
                  </FormLabel>
                  <FormControl>
                    <Select
                      value={field.value ?? ""}
                      onValueChange={(value) => {
                        field.onChange(value || null);
                        setActivePreset(null);
                      }}
                    >
                      <SelectTrigger className={triggerClassName}>
                        <SelectValue placeholder="Выберите месяц" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {MONTHS.map((month) => (
                          <SelectItem key={month.value} value={month.value}>
                            {month.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dateTo"
              render={({ field }) => (
                <FormItem className={fieldClassName}>
                  <FormLabel className="text-[12px] font-medium text-slate-500">
                    По
                  </FormLabel>
                  <FormControl>
                    <Select
                      value={field.value ?? ""}
                      onValueChange={(value) => {
                        field.onChange(value || null);
                        setActivePreset(null);
                      }}
                    >
                      <SelectTrigger className={triggerClassName}>
                        <SelectValue placeholder="Выберите месяц" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {MONTHS.map((month) => (
                          <SelectItem key={month.value} value={month.value}>
                            {month.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className={submitButtonClassName}>
              Применить
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className={presetButtonClass("thisMonth")}
              onClick={setThisMonth}
            >
              Этот месяц
            </Button>
            <Button
              type="button"
              className={presetButtonClass("1m")}
              onClick={() => setFromTodayMonths(1, "1m")}
            >
              Последний месяц
            </Button>
            <Button
              type="button"
              className={presetButtonClass("3m")}
              onClick={() => setFromTodayMonths(3, "3m")}
            >
              Последние 3 месяца
            </Button>
            <Button
              type="button"
              className={presetButtonClass("6m")}
              onClick={() => setFromTodayMonths(6, "6m")}
            >
              Последние 6 месяцев
            </Button>
            <Button
              type="button"
              className={presetButtonClass("12m")}
              onClick={() => setFromTodayMonths(12, "12m")}
            >
              Последние 12 месяцев
            </Button>
            <Button
              type="button"
              className={presetButtonClass("yearStart")}
              onClick={setFromYearStart}
            >
              С начала года
            </Button>
            <Button
              type="button"
              className={presetButtonClass("allTime")}
              onClick={setAllTime}
            >
              За все время
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
