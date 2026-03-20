"use client";

import { z } from "zod";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarRange, Scale } from "lucide-react";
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

const schema = z.object({
  dateFrom: z.date().nullable(),
  dateTo: z.date().nullable(),
  reportType: z.enum(["cash", "accrual"]).default("cash"),
});

type FormValues = z.infer<typeof schema>;

interface PeriodSelectorProps {
  onSubmit: (period: {
    dateFrom: Date;
    dateTo: Date;
    reportType: "cash" | "accrual";
  }) => void;
}

export function PeriodSelector({ onSubmit }: PeriodSelectorProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      dateFrom: null,
      dateTo: null,
      reportType: "cash",
    },
  });

  const reportType = useWatch({
    control: form.control,
    name: "reportType",
  });

  const handleDateRangeChange = (from: Date | null, to: Date | null) => {
    if (!from || !to) return;

    form.setValue("dateFrom", from);
    form.setValue("dateTo", to);

    onSubmit({
      dateFrom: from,
      dateTo: to,
      reportType: form.getValues("reportType"),
    });
  };

  return (
    <Accordion
      type="single"
      collapsible
      defaultValue="period"
      className="w-full"
    >
      <AccordionItem value="period" className="border-none">
        <AccordionTrigger className="rounded-2xl px-3 py-3 text-left hover:no-underline">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50">
              <CalendarRange className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Период и метод отчета
              </div>
              <div className="text-xs text-slate-500">
                Выберите диапазон месяцев и способ расчета PnL
              </div>
            </div>
          </div>
        </AccordionTrigger>

        <AccordionContent className="px-1 pb-2">
          <div className="rounded-[24px] bg-slate-50/80 p-3 md:p-4">
            <div className="space-y-4 rounded-[24px] border border-slate-200/70 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.25)]">
              <DateRangeFilter onDateRangeChange={handleDateRangeChange} />

              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 2xl:flex-row 2xl:items-center 2xl:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-sm">
                    <Scale className="h-4 w-4 text-slate-700" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Метод расчета
                    </div>
                    <div className="text-xs text-slate-500">
                      Переключение между кассовым методом и начислением
                    </div>
                  </div>
                </div>

                <Select
                  value={reportType}
                  onValueChange={(value: "cash" | "accrual") => {
                    form.setValue("reportType", value);

                    const { dateFrom, dateTo } = form.getValues();
                    if (dateFrom && dateTo) {
                      onSubmit({ dateFrom, dateTo, reportType: value });
                    }
                  }}
                >
                  <SelectTrigger className="h-11 w-full rounded-2xl border-slate-200 bg-white text-sm 2xl:w-[260px]">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="cash">Кассовый метод</SelectItem>
                    <SelectItem value="accrual">Метод начисления</SelectItem>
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
