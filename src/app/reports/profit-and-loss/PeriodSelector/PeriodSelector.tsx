"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar } from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";

import DateRangeFilter from "@/components/DateRange/DateRangeMonthFilter";

/* ===================== SCHEMA ===================== */
/* форма тут нужна только для состояния, не для строк */

const schema = z.object({
  dateFrom: z.date().nullable(),
  dateTo: z.date().nullable(),
  reportType: z.enum(["cash", "accrual"]).default("cash"),
});


type FormValues = z.infer<typeof schema>;


interface PeriodSelectorProps {
  onSubmit: (period: { dateFrom: Date; dateTo: Date; reportType: "cash" | "accrual" }) => void;
}

export function PeriodSelector({ onSubmit }: PeriodSelectorProps) {
// ...existing code...


  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      dateFrom: null,
      dateTo: null,
      reportType: "cash",
    },
  });

  const handleDateRangeChange = (from: Date | null, to: Date | null) => {
    if (!from || !to) return;
    form.setValue("dateFrom", from);
    form.setValue("dateTo", to);
    const reportType = form.getValues("reportType");
    onSubmit({
      dateFrom: from,
      dateTo: to,
      reportType,
    });
  };

  // const handleReportTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   form.setValue("reportType", e.target.value as "cash" | "accrual");
  //   // Если даты уже выбраны — сразу обновить
  //   const { dateFrom, dateTo } = form.getValues();
  //   if (dateFrom && dateTo) {
  //     onSubmit({ dateFrom, dateTo, reportType: e.target.value as "cash" | "accrual" });
  //   }
  // };

 return (
  <Accordion type="single" collapsible className="w-full">
    <AccordionItem value="period" className="border rounded-2xl">
      <AccordionTrigger className="px-4 py-3 hover:no-underline">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-50">
            <Calendar className="w-5 h-5 text-blue-600" />
          </div>
          <span className="text-lg font-semibold">Фильтры</span>
        </div>
      </AccordionTrigger>

      <AccordionContent>
        <div className="rounded-b-2xl border border-slate-200 bg-white">
          <div className="m-3 rounded-xl bg-slate-50 p-5 shadow-sm flex flex-col gap-6">

            {/* Дата + кнопка применить внутри DateRangeFilter */}
            <DateRangeFilter onDateRangeChange={handleDateRangeChange} />

            {/* Метод отчёта (после кнопки применить) */}
            <div className="flex items-center gap-3  ml-4">
              <span className="text-sm font-medium text-slate-600 whitespace-nowrap">
                Тип отчета:
              </span>

              <Select
                value={form.watch("reportType")}
                onValueChange={(value: "cash" | "accrual") => {
                  form.setValue("reportType", value);

                  const { dateFrom, dateTo } = form.getValues();
                  if (dateFrom && dateTo) {
                    onSubmit({ dateFrom, dateTo, reportType: value });
                  }
                }}
              >
                <SelectTrigger
                  className="
                    w-[220px]
                    h-9
                    rounded-lg
                    border-slate-200
                    bg-white
                    text-sm
                    focus:ring-2
                    focus:ring-blue-500/20
                  "
                >
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="cash">  Кассовый метод </SelectItem>
                  <SelectItem value="accrual"> Метод начисления</SelectItem>
                </SelectContent>
              </Select>
            </div>

          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  </Accordion>
);

}
