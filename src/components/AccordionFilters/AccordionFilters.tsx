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
        <AccordionTrigger className="rounded-2xl px-3 py-3 text-left hover:no-underline">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 shadow-sm">
              <CalendarRange className="h-4 w-4 text-blue-600" />
            </div>

            <div>
              <div className="text-sm font-semibold text-slate-900">
                Фильтры отчета
              </div>
              <div className="text-xs text-slate-500">
                Период, параметры среза и формат представления отчета
              </div>
            </div>
          </div>
        </AccordionTrigger>

        <AccordionContent className="px-1 pb-2">
          <div className="space-y-3 rounded-[26px] bg-slate-50/80 p-3 md:p-4">
            {children}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
