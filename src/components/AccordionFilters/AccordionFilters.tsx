"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CalendarRange } from "lucide-react";
import type { ReactNode } from "react";

interface AccordionFiltersProps {
  children: ReactNode;
}

export default function AccordionFilters({ children }: AccordionFiltersProps) {
  return (
    <Accordion
      type="single"
      collapsible
      defaultValue="filters"
      className="w-full"
    >
      <AccordionItem value="filters" className="border-none">
        <AccordionTrigger className="rounded-xl px-2 py-2 text-left hover:no-underline xl:px-2.5 xl:py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 shadow-sm">
              <CalendarRange className="h-3.5 w-3.5 text-blue-600" />
            </div>

            <div>
              <div className="text-[12px] font-semibold text-slate-900 xl:text-[13px]">
                Фильтры отчета
              </div>
              <div className="text-[10px] text-slate-500 xl:text-xs">
                Период, параметры среза и формат представления отчета
              </div>
            </div>
          </div>
        </AccordionTrigger>

        <AccordionContent className="px-1 pb-2">
          <div className="space-y-2 rounded-[20px] bg-slate-50/80 p-2 md:p-3 2xl:rounded-[24px] 2xl:p-4">
            {children}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
