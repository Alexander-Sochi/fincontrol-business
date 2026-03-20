"use client";

import { ControllerRenderProps } from "react-hook-form";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type DateRangeControllerRenderProps = ControllerRenderProps<
  {
    yearFrom: Date | null;
    yearTo: Date | null;
  },
  "yearFrom" | "yearTo"
>;

const generateYearOptions = () => {
  const currentYear = new Date().getFullYear();
  const years = [];
  const startYear = 2020;
  for (let year = currentYear; year >= startYear; year -= 1) {
    years.push(year);
  }
  return years;
};

export default function YearPicker({
  field,
}: {
  field: DateRangeControllerRenderProps;
}) {
  const years = generateYearOptions();

  const handleYearChange = (year: string) => {
    const date = new Date(parseInt(year), 0, 1);
    field.onChange(date);
  };

  return (
    <Select
      onValueChange={handleYearChange}
      value={field.value ? format(field.value, "yyyy") : undefined}
    >
      <SelectTrigger
        className={cn(
          "h-12 w-full rounded-2xl border-slate-200 bg-white pl-3 text-left font-normal",
          !field.value && "text-muted-foreground",
        )}
      >
        <SelectValue placeholder="Выберите год" />
      </SelectTrigger>
      <SelectContent>
        {years.map((year) => (
          <SelectItem key={year} value={year.toString()}>
            {year}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
