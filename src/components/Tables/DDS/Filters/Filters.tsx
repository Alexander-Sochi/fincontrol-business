"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdditionalDataTransaction } from "@/types/types";
import { useState } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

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

const RADIO_BUTTONS = [
  "По статьям",
  "По видам деятельности",
  "По счетам",
  "По контрагентам",
  "По проектам",
  "Аналитика",
];

export default function Filters({
  additionalData,
  onFiltersChange,
  currentFilters
}: FiltersProps) {
  const [activeButton, setActiveButton] = useState<string>(RADIO_BUTTONS[0]);
  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      accountId: currentFilters.accountId || null,
      month: currentFilters.month || null,
    }
  });

  const activeFilter = Object.entries(currentFilters).find(([, value]) => value !== null)?.[0];

  function onSubmit(data: FilterFormValues) {
    onFiltersChange({
      accountId: data.accountId === 'all' ? null : data.accountId,
      month: data.month === 'all' ? null : data.month,
    });
  }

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
    <div className="space-y-4">
      <div className="p-3 rounded-[30px] inline-block max-w-[240px] sm:min-w-full lg:min-w-fit">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col lg:flex-row lg:items-center gap-4 md:gap-3"
          >
            <div className="flex flex-col sm:flex-row gap-4 md:gap-3 flex-wrap">
              <FormField
                control={form.control}
                name="accountId"
                render={({ field }) => (
                  <FormItem className="flex-1 bg-white p-2 rounded-[20px] min-w-[170px] max-w-[200px] sm:max-w-[170px]">
                    <FormLabel className="text-gray-500 pl-2">Счет:</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || "all"}
                      disabled={!!activeFilter && activeFilter !== 'accountId'}
                    >
                      <FormControl>
                        <SelectTrigger className="h-[48px] rounded-3xl pt-[8px]">
                          <SelectValue placeholder="Расчетный счет" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="all">Все счета</SelectItem>
                        {additionalData.accounts?.map((account) => (
                          <SelectItem key={account.id} value={account.id}>{account.name}</SelectItem>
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
                  <FormItem className="flex-1 bg-white p-2 rounded-[20px] min-w-[170px] max-w-[200px] sm:max-w-[170px]">
                    <FormLabel className="text-gray-500 pl-2">Месяц:</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || "all"}
                      disabled={!!activeFilter && activeFilter !== 'month'}
                    >
                      <FormControl>
                        <SelectTrigger className="h-[48px] rounded-3xl pt-[8px]">
                          <SelectValue placeholder="Выберите месяц" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="all">Все месяцы</SelectItem>
                        {MONTHS.map((month) => (
                          <SelectItem key={month.value} value={month.label.toLowerCase()}>
                            {month.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-col justify-between p-2 h-[96px] w-[120px]">
                <Button type="submit" className="h-9 rounded-3xl pb-2 w-[100px]">
                  Применить
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-3xl w-[100px]"
                  onClick={handleReset}
                >
                  Сбросить
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </div>
      <RadioGroup
        defaultValue={RADIO_BUTTONS[0]}
        onValueChange={setActiveButton}
        className="flex flex-wrap items-center gap-1 border-t-2 border-slate-200 px-3 pt-2"
      >
        {RADIO_BUTTONS.map((btn) => (
          <div
            key={btn}
            onClick={() => setActiveButton(btn)}
            className={`${
              activeButton === btn ? "bg-primary text-white" : "bg-gray-200 text-slate-500"
            } flex cursor-pointer items-center rounded-3xl px-5 py-4`}
          >
            <RadioGroupItem
              value={btn}
              id={btn}
              checked={activeButton === btn}
              className="hidden"
            />
            <Label htmlFor={btn} className="cursor-pointer">
              {btn}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );
} 