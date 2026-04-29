"use client";

import { useEffect } from "react";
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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  EMPTY_COST_PRICE_FILTERS,
  type CostPriceFilters,
} from "@/types/costPrice";

const filtersSchema = z.object({
  barcode: z.string(),
  wbArticle: z.string(),
  size: z.string(),
  sellersArticle: z.string(),
  brandName: z.string(),
});

type FiltersFormValues = z.infer<typeof filtersSchema>;

const FIELDS: Array<{
  name: keyof FiltersFormValues;
  label: string;
  placeholder: string;
}> = [
  {
    name: "barcode",
    label: "Баркод",
    placeholder: "Например, 2000000000000",
  },
  {
    name: "wbArticle",
    label: "Артикул WB",
    placeholder: "Введите артикул WB",
  },
  {
    name: "size",
    label: "Размер",
    placeholder: "Введите размер",
  },
  {
    name: "sellersArticle",
    label: "Артикул продавца",
    placeholder: "Введите артикул",
  },
  {
    name: "brandName",
    label: "Бренд",
    placeholder: "Введите бренд",
  },
];

function normalizeFilters(values: FiltersFormValues): CostPriceFilters {
  return {
    barcode: values.barcode.trim(),
    wbArticle: values.wbArticle.trim(),
    size: values.size.trim(),
    sellersArticle: values.sellersArticle.trim(),
    brandName: values.brandName.trim(),
  };
}

export default function CostPriceFiltersForm({
  value,
  onApply,
  onReset,
}: {
  value: CostPriceFilters;
  onApply: (filters: CostPriceFilters) => void;
  onReset: () => void;
}) {
  const form = useForm<FiltersFormValues>({
    resolver: zodResolver(filtersSchema),
    defaultValues: value,
  });

  useEffect(() => {
    form.reset(value);
  }, [form, value]);

  const handleSubmit = (values: FiltersFormValues) => {
    onApply(normalizeFilters(values));
  };

  const handleReset = () => {
    form.reset(EMPTY_COST_PRICE_FILTERS);
    onReset();
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="grid gap-3 md:grid-cols-2 min-[1280px]:grid-cols-3 min-[1700px]:grid-cols-[repeat(5,minmax(0,1fr))_auto]"
      >
        {FIELDS.map((fieldConfig) => (
          <FormField
            key={fieldConfig.name}
            control={form.control}
            name={fieldConfig.name}
            render={({ field }) => (
              <FormItem className="rounded-[20px] border border-slate-200 bg-white p-3 shadow-sm">
                <FormLabel className="px-1 text-[11px] font-medium text-slate-500">
                  {fieldConfig.label}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="h-11 rounded-2xl border-slate-200 bg-slate-50 px-3 text-sm"
                    placeholder={fieldConfig.placeholder}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        ))}

        <div className="flex flex-col gap-2 md:col-span-2 md:flex-row min-[1280px]:col-span-3 min-[1700px]:col-span-1 min-[1700px]:w-[154px] min-[1700px]:flex-col min-[1700px]:justify-end">
          <Button
            type="submit"
            className="h-11 rounded-2xl px-4 text-sm font-medium md:flex-1 min-[1700px]:flex-none"
          >
            Применить
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-2xl px-4 text-sm font-medium md:flex-1 min-[1700px]:flex-none"
            onClick={handleReset}
          >
            Сбросить
          </Button>
        </div>
      </form>
    </Form>
  );
}
