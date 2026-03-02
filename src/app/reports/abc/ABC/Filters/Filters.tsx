
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useEffect, useState } from "react";
import { FiltersABC } from "@/types/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const filterSchema = z.object({
  tax: z.string().nullable().refine(val => !val || (!isNaN(parseFloat(val)) && parseFloat(val) >= 0 && parseFloat(val) <= 100), { message: "Значение должно быть от 0 до 100" }),
  kpiManager: z.string().nullable().refine(val => !val || (!isNaN(parseFloat(val)) && parseFloat(val) >= 0 && parseFloat(val) <= 100), { message: "Значение должно быть от 0 до 100" }),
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

export default function Filters({ onFiltersChange, onColumnsChange = () => {}, availableColumns = {}, defaultVisibleColumns = {} }: FiltersProps) {
  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      tax: null,
      kpiManager: null,
      reportType: "Barcode",
      isUnit: true,
    },
  });

  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(defaultVisibleColumns);

  useEffect(() => {
    onColumnsChange(visibleColumns);
    localStorage.setItem("abc_table_visibility", JSON.stringify(visibleColumns));
  }, [visibleColumns, onColumnsChange]);

const onSubmit = (data: FilterFormValues) => {
  console.log("[Filters] Submitting filters:", data);
  onFiltersChange(data); // data.isUnit будет учитываться в fetchABCWithDate
};


  const handleReset = () => {
    form.reset({ tax: null, kpiManager: null, reportType: "Article", isUnit: false });
    onFiltersChange({ tax: null, kpiManager: null, reportType: "Article", isUnit: false });
    setVisibleColumns(defaultVisibleColumns);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col lg:flex-row lg:items-center gap-4 flex-wrap">
        <div className="flex flex-col sm:flex-row gap-4 flex-wrap">
          {["tax", "kpiManager"].map((fieldName) => (
            <FormField key={fieldName} control={form.control} name={fieldName as "tax" | "kpiManager"} render={({ field }) => (
              <FormItem className="flex-1 bg-white p-2 rounded-[20px] min-w-[170px] max-w-[200px]">
                <FormLabel className="text-gray-500 pl-2">{fieldName === "tax" ? "Налоговая ставка" : "KPI менеджера"}</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    placeholder="Пример: 22.11"
                    value={field.value ?? ""}
                    onChange={e => field.onChange(e.target.value)}
                    className="h-[48px] rounded-3xl"
                  />
                </FormControl>
                <FormMessage/>
              </FormItem>
            )}/>
          ))}

          <FormField control={form.control} name="reportType" render={({ field }) => (
            <FormItem className="flex-1 bg-white p-2 rounded-[20px] min-w-[170px]">
              <FormLabel className="text-gray-500 pl-2">Тип отчёта ABC</FormLabel>
              <FormControl>
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger className="h-[48px] rounded-3xl px-3 bg-white border">
                    <SelectValue placeholder="Выберите тип отчёта"/>
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl bg-white shadow-lg">
                    <SelectItem value="Article">По артикулу</SelectItem>
                    <SelectItem value="Barcode">По баркоду</SelectItem>
                    <SelectItem value="ProductType">По категории</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage/>
            </FormItem>
          )}/>

          <FormField control={form.control} name="isUnit" render={({ field }) => (
            <FormItem className="flex items-center gap-2 bg-white p-4 rounded-[20px] h-[96px]">
              <Checkbox
                id="unit-view"
                checked={field.value ?? false}
                onCheckedChange={field.onChange}
              />
              <FormLabel htmlFor="unit-view" className="text-sm text-gray-700 cursor-pointer">Поштучный отчёт</FormLabel>
            </FormItem>
          )}/>

          <div className="flex flex-col justify-between p-2 h-[96px] w-[120px]">
            <Button type="submit" className="h-9 rounded-3xl w-[100px]">Применить</Button>
            <Button type="button" variant="outline" className="h-9 rounded-3xl w-[100px]" onClick={handleReset}>Сбросить</Button>
          </div>
        </div>
      </form>

      {availableColumns && Object.keys(availableColumns).length > 0 && (
        <div className="mt-4">
          <h4 className="font-semibold mb-2">Отображение столбцов</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {Object.entries(availableColumns).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <Checkbox checked={visibleColumns[key]} onCheckedChange={(val) => setVisibleColumns(prev => ({ ...prev, [key]: Boolean(val) }))}/>
                {label}
              </label>
            ))}
          </div>
        </div>
      )}
    </Form>
  );
}
