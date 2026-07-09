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
import type { ProfitAndLossReportMethod } from "@/lib/ai/types";

const REPORT_METHODS = ["cash", "accrual", "wildberries", "ozon"] as const;

const schema = z.object({
  dateFrom: z.date().nullable(),
  dateTo: z.date().nullable(),
  reportType: z.enum(REPORT_METHODS).default("cash"),
});

type FormValues = z.infer<typeof schema>;

interface PeriodSelectorProps {
  onSubmit: (period: {
    dateFrom: Date;
    dateTo: Date;
    reportType: ProfitAndLossReportMethod;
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
    if (!from || !to) {
      return;
    }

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
        <AccordionTrigger className="rounded-xl px-2 py-2 text-left hover:no-underline">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
              <CalendarRange className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <div>
              <div className="text-[13px] font-semibold text-slate-900">
                Период и источник отчета
              </div>
              <div className="text-[11px] text-slate-500">
                Сначала выберите метод расчета, затем укажите диапазон месяцев.
              </div>
            </div>
          </div>
        </AccordionTrigger>

        <AccordionContent className="px-0.5 pb-1.5">
          <div className="rounded-[18px] bg-slate-50/80 p-2.5 md:p-3">
            <div className="grid gap-3 rounded-[18px] border border-slate-200/70 bg-white p-3 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.25)] xl:grid-cols-[320px_minmax(0,1fr)] xl:items-stretch">
              <div className="flex h-full flex-col rounded-[18px] border border-slate-200 bg-slate-50/80 p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm">
                    <Scale className="h-3.5 w-3.5 text-slate-700" />
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold text-slate-900">
                      Метод расчета
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Выберите источник и способ расчета отчета.
                    </div>
                  </div>
                </div>

                <div className="mt-3 xl:mt-4 xl:pt-[22px]">
                  <Select
                    value={reportType}
                    onValueChange={(value) => {
                      const nextValue = value as ProfitAndLossReportMethod;
                      form.setValue("reportType", nextValue);

                      const { dateFrom, dateTo } = form.getValues();
                      if (dateFrom && dateTo) {
                        onSubmit({ dateFrom, dateTo, reportType: nextValue });
                      }
                    }}
                  >
                    <SelectTrigger className="h-[38px] w-full rounded-xl border-slate-200 bg-white text-[12px]">
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value="cash">Кассовый метод</SelectItem>
                      <SelectItem value="accrual">Метод начисления</SelectItem>
                      <SelectItem value="wildberries">Wildberries</SelectItem>
                      <SelectItem value="ozon">Ozon</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="rounded-[18px] border border-slate-200 bg-slate-50/60 p-3">
                <div className="mb-2 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm">
                    <CalendarRange className="h-3.5 w-3.5 text-blue-600" />
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold text-slate-900">
                      Период отчета
                    </div>
                    <div className="text-[11px] text-slate-500">
                      После выбора метода укажите диапазон месяцев.
                    </div>
                  </div>
                </div>

                <DateRangeFilter
                  onDateRangeChange={handleDateRangeChange}
                  compactControls
                />
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
