import { useEffect } from "react";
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
  initialRange?: {
    dateFrom: Date;
    dateTo: Date;
  };
}

export default function DateRangeYearFilter({
  onDateRangeChange,
  initialRange,
}: DateRangeYearFilterProps) {
  const form = useForm<YearRangeFormValues>({
    resolver: zodResolver(yearRangeSchema),
    mode: "onChange",
    defaultValues: initialRange
      ? {
          yearFrom: initialRange.dateFrom,
          yearTo: initialRange.dateTo,
        }
      : undefined,
  });

  useEffect(() => {
    if (!initialRange) {
      return;
    }

    form.reset({
      yearFrom: initialRange.dateFrom,
      yearTo: initialRange.dateTo,
    });
  }, [form, initialRange]);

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
    if (initialRange) {
      const dateFrom = new Date(initialRange.dateFrom);
      const dateTo = new Date(initialRange.dateTo);

      form.reset({
        yearFrom: dateFrom,
        yearTo: dateTo,
      });
      onDateRangeChange(dateFrom, dateTo);
      return;
    }

    form.reset();
    onDateRangeChange(null, null);
  };

  return (
    <div className="rounded-[18px] border border-slate-200/80 bg-white px-3 py-3 shadow-[0_16px_36px_-30px_rgba(15,23,42,0.22)] 2xl:rounded-[22px] 2xl:px-4 2xl:py-4">
      <div className="mb-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700 xl:text-[11px]">
          <CalendarRange className="h-3.5 w-3.5" />
          Периоды
        </div>
        <div className="mt-2 text-[12px] text-slate-500">
          Выберите диапазон лет для построения отчета.
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
          <div className="grid gap-2.5 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] 2xl:items-end">
            <FormField
              control={form.control}
              name="yearFrom"
              render={({ field }) => (
                <FormItem className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                  <FormLabel
                    className={cn(
                      "text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500",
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
                <FormItem className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                  <FormLabel
                    className={cn(
                      "text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500",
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
              <Button type="submit" className="h-[38px] rounded-xl px-4 text-[12px]">
                Применить
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-[38px] rounded-xl px-4 text-[12px]"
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
