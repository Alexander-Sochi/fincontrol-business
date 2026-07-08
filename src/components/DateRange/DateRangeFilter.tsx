"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import DateRangePicker from "@/components/DatePicker/DateRangePicker";
import { Form, FormItem, FormLabel } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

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
    },
  );

type DateRangeFormValues = z.infer<typeof dateRangeSchema>;

interface DateRangeFilterProps {
  onDateRangeChange: (dateFrom: Date | null, dateTo: Date | null) => void;
  initialDateFrom?: Date | null;
  initialDateTo?: Date | null;
  initialPreset?: string | null;
}

export default function DateRangeFilter({
  onDateRangeChange,
  initialDateFrom = null,
  initialDateTo = null,
  initialPreset = null,
}: DateRangeFilterProps) {
  const form = useForm<DateRangeFormValues>({
    resolver: zodResolver(dateRangeSchema),
    mode: "onChange",
    defaultValues: {
      dateFrom: initialDateFrom,
      dateTo: initialDateTo,
    },
  });

  const [activePreset, setActivePreset] = useState<string | null>(
    initialPreset,
  );

  const setRange = (from: Date, to: Date, presetKey?: string) => {
    form.setValue("dateFrom", from);
    form.setValue("dateTo", to);
    onDateRangeChange(from, to);
    setActivePreset(presetKey ?? null);
  };

  const daysAgo = (days: number, key: string) => {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - days);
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
      "lastMonth",
    );
  };

  const getQuarter = (date: Date) => Math.floor(date.getMonth() / 3);

  const thisQuarter = () => {
    const now = new Date();
    const quarter = getQuarter(now);
    setRange(new Date(now.getFullYear(), quarter * 3, 1), now, "thisQuarter");
  };

  const lastQuarter = () => {
    const now = new Date();
    let quarter = getQuarter(now) - 1;
    let year = now.getFullYear();

    if (quarter < 0) {
      quarter = 3;
      year -= 1;
    }

    setRange(
      new Date(year, quarter * 3, 1),
      new Date(year, quarter * 3 + 3, 0),
      "lastQuarter",
    );
  };

  const thisYear = () => {
    const now = new Date();
    setRange(new Date(now.getFullYear(), 0, 1), now, "thisYear");
  };

  const lastYear = () => {
    const year = new Date().getFullYear() - 1;
    setRange(new Date(year, 0, 1), new Date(year, 11, 31), "lastYear");
  };

  const handleClear = () => {
    form.reset({
      dateFrom: initialDateFrom,
      dateTo: initialDateTo,
    });
    onDateRangeChange(initialDateFrom, initialDateTo);
    setActivePreset(initialPreset);
  };

  const onSubmit = (data: DateRangeFormValues) => {
    onDateRangeChange(data.dateFrom, data.dateTo);
    setActivePreset(null);
  };

  const hasError =
    !!form.formState.errors.dateFrom || !!form.formState.errors.dateTo;
  const [dateFrom, dateTo] = useWatch({
    control: form.control,
    name: ["dateFrom", "dateTo"],
  });

  const presetBtn = (key: string) =>
    `h-[34px] rounded-xl border px-3 text-[12px] transition ${
      activePreset === key
        ? "border-[#1f75ff] bg-[#1f75ff] text-white"
        : "border-[#d0d5dd] bg-white text-[#344054] hover:bg-[#f2f4f7]"
    }`;

  return (
    <div className="rounded-lg p-2">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-2.5"
        >
          <div className="grid gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap xl:items-end">
            <FormItem className="flex w-full flex-col sm:col-span-2 xl:w-auto">
              <FormLabel className="text-[11px] font-medium text-slate-500">
                Период
              </FormLabel>
              <DateRangePicker
                value={
                  dateFrom
                    ? { from: dateFrom, to: dateTo ?? undefined }
                    : undefined
                }
                onChange={(range) => {
                  form.setValue("dateFrom", range?.from ?? null, {
                    shouldValidate: true,
                  });
                  form.setValue("dateTo", range?.to ?? null, {
                    shouldValidate: true,
                  });
                  setActivePreset(null);
                }}
                buttonClassName="h-10 w-full rounded-xl px-3 text-[12px] xl:w-[270px]"
              />
            </FormItem>

            <Button
              type="submit"
              className="h-10 w-full rounded-xl px-4 text-[12px] xl:w-auto"
              disabled={hasError || !dateFrom || !dateTo}
            >
              Применить
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-10 w-full rounded-xl px-4 text-[12px] xl:w-auto"
              onClick={handleClear}
            >
              Сбросить
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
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
