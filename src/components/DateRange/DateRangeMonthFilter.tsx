"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

/* ================= SCHEMA ================= */

const dateRangeSchema = z.object({
  dateFrom: z.string().nullable(),
  dateTo: z.string().nullable(),
});

type DateRangeFormValues = z.infer<typeof dateRangeSchema>;

interface DateRangeFilterProps {
  onDateRangeChange: (dateFrom: Date | null, dateTo: Date | null) => void;
}

/* ================ MONTHS ================= */

const generateMonths = (startYear = 2022) => {
  const now = new Date();
  const months: { value: string; label: string }[] = [];

  let year = now.getFullYear();
  let month = now.getMonth();

  while (year >= startYear) {
    months.push({
      value: `${year}-${String(month + 1).padStart(2, "0")}`,
      label: new Date(year, month).toLocaleString("ru", {
        month: "long",
        year: "numeric",
      }),
    });

    month--;
    if (month < 0) {
      month = 11;
      year--;
    }
  }

  return months;
};

const MONTHS = generateMonths();

/* ================ UTILS ================= */

const parseYmToDateRange = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return {
    from: new Date(y, m - 1, 1, 0, 0, 0, 0),
    to: new Date(y, m, 0, 23, 59, 59, 999),
  };
};

const dateToYm = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/* ================= COMPONENT ================= */

export default function DateRangeFilter({
  onDateRangeChange,
}: DateRangeFilterProps) {
  const form = useForm<DateRangeFormValues>({
    resolver: zodResolver(dateRangeSchema),
    defaultValues: {
      dateFrom: null,
      dateTo: null,
    },
  });

  const { handleSubmit, setValue, reset } = form;
  const [activePreset, setActivePreset] = useState<string | null>(null);

  /* ========== PRESET DETECTION ========== */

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

    if (
      from.getFullYear() === now.getFullYear() &&
      from.getMonth() === 0
    ) {
      return "yearStart";
    }

    return null;
  };

  /* ========== RANGE HELPERS ========== */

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

  /* ========== MANUAL SUBMIT ========== */

  const onSubmit = (data: DateRangeFormValues) => {
    if (!data.dateFrom || !data.dateTo) return;

    const { from } = parseYmToDateRange(data.dateFrom);
    const toRange = parseYmToDateRange(data.dateTo).to;

    onDateRangeChange(from, toRange);
    setActivePreset(detectPreset(from, toRange));
  };

  /* ========== PRESET BUTTON STYLE ========== */

  const presetBtn = (key: string) =>
    `rounded-3xl h-9 px-4 border transition
     ${
       activePreset === key
         ? "bg-[#1f75ff] border-[#1f75ff] text-white"
         : "bg-white border-[#d0d5dd] text-[#344054] hover:bg-[#f2f4f7]"
     }`;

  /* ========== UI ========== */

  return (
    <div className="p-4 rounded-lg">
      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-3 items-end">
            <FormField
              control={form.control}
              name="dateFrom"
              render={({ field }) => (
                <FormItem className="flex flex-col min-w-[180px]">
                  <FormLabel className="text-gray-500">С</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value ?? ""}
                      onValueChange={(v) => {
                        field.onChange(v || null);
                        setActivePreset(null);
                      }}
                    >
                      <SelectTrigger className="h-[48px] rounded-3xl w-[220px] sm:w-[260px]">
                        <SelectValue placeholder="Выберите месяц" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {MONTHS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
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
                <FormItem className="flex flex-col min-w-[180px]">
                  <FormLabel className="text-gray-500">По</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value ?? ""}
                      onValueChange={(v) => {
                        field.onChange(v || null);
                        setActivePreset(null);
                      }}
                    >
                      <SelectTrigger className="h-[48px] rounded-3xl w-[220px] sm:w-[260px]">
                        <SelectValue placeholder="Выберите месяц" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {MONTHS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="h-10 rounded-3xl px-6">
              Применить
            </Button>
          </div>

          {/* ===== PRESETS ===== */}
          <div className="flex flex-wrap gap-2">
            <Button className={presetBtn("thisMonth")} onClick={setThisMonth}>
              Этот месяц
            </Button>

            <Button className={presetBtn("1m")} onClick={() => setFromTodayMonths(1, "1m")}>
              Последний месяц
            </Button>
            <Button className={presetBtn("3m")} onClick={() => setFromTodayMonths(3, "3m")}>
              Последние 3 месяца
            </Button>
            <Button className={presetBtn("6m")} onClick={() => setFromTodayMonths(6, "6m")}>
              Последние 6 месяцев
            </Button>
            <Button className={presetBtn("12m")} onClick={() => setFromTodayMonths(12, "12m")}>
              Последние 12 месяцев
            </Button>

            <Button className={presetBtn("yearStart")} onClick={setFromYearStart}>
              С начала года
            </Button>
            <Button className={presetBtn("allTime")} onClick={setAllTime}>
              За всё время
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
