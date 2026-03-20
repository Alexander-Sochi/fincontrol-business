"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SlidersHorizontal } from "lucide-react";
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
import type { AdditionalDataTransaction } from "@/types/types";

const filterSchema = z.object({
  accountId: z.string().nullable(),
  month: z.string().nullable(),
});

type FilterFormValues = z.infer<typeof filterSchema>;

interface FiltersProps {
  additionalData: Partial<AdditionalDataTransaction>;
  onFiltersChange: (filters: FilterFormValues) => void;
  currentFilters: {
    accountId: string | null;
    month: string | null;
  };
}

const MONTHS = [
  { value: "1", label: "Январь" },
  { value: "2", label: "Февраль" },
  { value: "3", label: "Март" },
  { value: "4", label: "Апрель" },
  { value: "5", label: "Май" },
  { value: "6", label: "Июнь" },
  { value: "7", label: "Июль" },
  { value: "8", label: "Август" },
  { value: "9", label: "Сентябрь" },
  { value: "10", label: "Октябрь" },
  { value: "11", label: "Ноябрь" },
  { value: "12", label: "Декабрь" },
];

export default function Filters({
  additionalData,
  onFiltersChange,
  currentFilters,
}: FiltersProps) {
  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      accountId: currentFilters.accountId || null,
      month: currentFilters.month || null,
    },
  });

  const activeFilter = Object.entries(currentFilters).find(
    ([, value]) => value !== null,
  )?.[0];

  const onSubmit = (data: FilterFormValues) => {
    onFiltersChange({
      accountId: data.accountId === "all" ? null : data.accountId,
      month: data.month === "all" ? null : data.month,
    });
  };

  const handleReset = () => {
    form.reset({
      accountId: null,
      month: null,
    });

    onFiltersChange({
      accountId: null,
      month: null,
    });
  };

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white px-4 py-4 shadow-[0_16px_36px_-30px_rgba(15,23,42,0.22)]">
      <div className="mb-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <SlidersHorizontal className="h-4 w-4" />
          Фильтры
        </div>
        <div className="mt-2 text-sm text-slate-500">
          Уточните отчет по счету или конкретному месяцу.
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] 2xl:items-end">
            <FormField
              control={form.control}
              name="accountId"
              render={({ field }) => (
                <FormItem className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Счет
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value || "all"}
                    disabled={!!activeFilter && activeFilter !== "accountId"}
                  >
                    <FormControl>
                      <SelectTrigger className="mt-2 h-11 rounded-2xl border-slate-200 bg-white">
                        <SelectValue placeholder="Расчетный счет" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="all">Все счета</SelectItem>
                      {additionalData.accounts?.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="month"
              render={({ field }) => (
                <FormItem className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Месяц
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value || "all"}
                    disabled={!!activeFilter && activeFilter !== "month"}
                  >
                    <FormControl>
                      <SelectTrigger className="mt-2 h-11 rounded-2xl border-slate-200 bg-white">
                        <SelectValue placeholder="Выберите месяц" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="all">Все месяцы</SelectItem>
                      {MONTHS.map((month) => (
                        <SelectItem
                          key={month.value}
                          value={month.label.toLowerCase()}
                        >
                          {month.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-wrap gap-2 xl:justify-end">
              <Button type="submit" className="h-11 rounded-2xl px-5">
                Применить
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-2xl px-5"
                onClick={handleReset}
              >
                Сбросить
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
