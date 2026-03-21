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
        <AccordionTrigger className="rounded-xl px-2 py-2 text-left hover:no-underline">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
              <CalendarRange className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <div>
              <div className="text-[13px] font-semibold text-slate-900">
                Период и метод отчета
              </div>
              <div className="text-[11px] text-slate-500">
                Выберите диапазон месяцев и способ расчета PnL
              </div>
            </div>
          </div>
        </AccordionTrigger>

        <AccordionContent className="px-0.5 pb-1.5">
          <div className="rounded-[18px] bg-slate-50/80 p-2.5 md:p-3">
            <div className="space-y-3 rounded-[18px] border border-slate-200/70 bg-white p-3 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.25)]">
              <DateRangeFilter onDateRangeChange={handleDateRangeChange} />

              <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm">
                    <Scale className="h-3.5 w-3.5 text-slate-700" />
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold text-slate-900">
                      Метод расчета
                    </div>
                    <div className="text-[11px] text-slate-500">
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
                  <SelectTrigger className="h-[38px] w-full rounded-xl border-slate-200 bg-white text-[12px] 2xl:w-[220px]">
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
