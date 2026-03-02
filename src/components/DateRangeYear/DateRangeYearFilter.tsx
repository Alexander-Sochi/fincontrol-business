import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import YearPicker from "@/components/DatePicker/YearPicker";

const yearRangeSchema = z.object({
  yearFrom: z.date({
    required_error: "Введите год начала",
  }),
  yearTo: z.date({
    required_error: "Введите год окончания",
  }),
}).refine((data) => {
  if (data.yearFrom && data.yearTo) {
    return data.yearFrom <= data.yearTo;
  }
  return true;
}, {
  message: "Год начала должен быть меньше или равен году окончания",
  path: ["yearFrom"],
});

type YearRangeFormValues = z.infer<typeof yearRangeSchema>;

interface DateRangeYearFilterProps {
  onDateRangeChange: (dateFrom: Date | null, dateTo: Date | null) => void;
}

export default function DateRangeYearFilter({ onDateRangeChange }: DateRangeYearFilterProps) {
  const form = useForm<YearRangeFormValues>({
    resolver: zodResolver(yearRangeSchema),
    mode: "onChange"
  });

  const yearFromError = form.formState.errors.yearFrom;
  const yearToError = form.formState.errors.yearTo;
  const hasError = !!yearFromError || !!yearToError;

  function onSubmit(data: YearRangeFormValues) {
    if (!hasError) {
      const dateFrom = new Date(data.yearFrom);
      dateFrom.setMonth(0, 1);
      
      const dateTo = new Date(data.yearTo);
      dateTo.setMonth(11, 31);
      
      onDateRangeChange(dateFrom, dateTo);
    }
  }

  const handleClear = () => {
    form.reset();
    onDateRangeChange(null, null);
  };

  return (
    <div className="p-4 rounded-lg">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex items-center"
        >
          <div className="gap-2 flex flex-col md:flex-row lg:flex-row">
            <div className="max-w-[240px] items-center">
              <FormField
                control={form.control}
                name="yearFrom"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormLabel className={cn(
                      "text-gray-500 whitespace-nowrap",
                      hasError && "text-red-500 font-medium"
                    )}>
                      Период: с
                    </FormLabel>
                    <div className="w-[200px]">
                      <YearPicker field={field} />
                    </div>
                  </FormItem>
                )}
              />
            </div>
            <div className="max-w-[240px] items-center">
              <FormField
                control={form.control}
                name="yearTo"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormLabel className={cn(
                      "text-gray-500",
                      hasError && "text-red-500 font-medium"
                    )}>
                      по
                    </FormLabel>
                    <div className="w-[200px]">
                      <YearPicker field={field} />
                    </div>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex gap-2 pt-4 max-w-[240px]">
              <Button 
                type="submit" 
                variant="default"
                className="h-10 rounded-3xl px-6"
              >
                Применить
              </Button>
              <Button 
                type="button" 
                variant="outline"
                className="h-10 rounded-3xl px-6"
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
