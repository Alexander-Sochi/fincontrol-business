import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarRange } from "lucide-react";
import { Form, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import YearPicker from "@/components/DatePicker/YearPicker";

const yearRangeSchema = z
  .object({
    yearFrom: z.date({
      required_error: "Введите год начала",
    }),
    yearTo: z.date({
      required_error: "Введите год окончания",
    }),
  })
  .refine(
    (data) => {
      if (data.yearFrom && data.yearTo) {
        return data.yearFrom <= data.yearTo;
      }
      return true;
    },
    {
      message: "Год начала должен быть меньше или равен году окончания",
      path: ["yearFrom"],
    },
  );

type YearRangeFormValues = z.infer<typeof yearRangeSchema>;

interface DateRangeYearFilterProps {
  onDateRangeChange: (dateFrom: Date | null, dateTo: Date | null) => void;
}

export default function DateRangeYearFilter({
  onDateRangeChange,
}: DateRangeYearFilterProps) {
  const form = useForm<YearRangeFormValues>({
    resolver: zodResolver(yearRangeSchema),
    mode: "onChange",
  });

  const yearFromError = form.formState.errors.yearFrom;
  const yearToError = form.formState.errors.yearTo;
  const hasError = !!yearFromError || !!yearToError;

  const onSubmit = (data: YearRangeFormValues) => {
    if (hasError) return;

    const dateFrom = new Date(data.yearFrom);
    dateFrom.setMonth(0, 1);

    const dateTo = new Date(data.yearTo);
    dateTo.setMonth(11, 31);

    onDateRangeChange(dateFrom, dateTo);
  };

  const handleClear = () => {
    form.reset();
    onDateRangeChange(null, null);
  };

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white px-4 py-4 shadow-[0_16px_36px_-30px_rgba(15,23,42,0.22)]">
      <div className="mb-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <CalendarRange className="h-4 w-4" />
          Периоды
        </div>
        <div className="mt-2 text-sm text-slate-500">
          Выберите диапазон лет для построения отчета.
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] 2xl:items-end">
            <FormField
              control={form.control}
              name="yearFrom"
              render={({ field }) => (
                <FormItem className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                  <FormLabel
                    className={cn(
                      "text-xs font-medium uppercase tracking-wide text-slate-500",
                      hasError && "text-rose-500",
                    )}
                  >
                    Период с
                  </FormLabel>
                  <div className="mt-2">
                    <YearPicker field={field} />
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="yearTo"
              render={({ field }) => (
                <FormItem className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                  <FormLabel
                    className={cn(
                      "text-xs font-medium uppercase tracking-wide text-slate-500",
                      hasError && "text-rose-500",
                    )}
                  >
                    Период по
                  </FormLabel>
                  <div className="mt-2">
                    <YearPicker field={field} />
                  </div>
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
                onClick={handleClear}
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
