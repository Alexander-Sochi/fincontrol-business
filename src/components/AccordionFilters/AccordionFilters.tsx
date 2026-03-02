"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Calendar } from "lucide-react";
import { ReactNode } from "react";

interface AccordionFiltersProps {
  children: ReactNode;
}

export default function AccordionFilters({ children }: AccordionFiltersProps) {
  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="filters" className="border rounded-2xl">
        <AccordionTrigger className="px-4 py-3 hover:no-underline">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-50">
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>

            <span className="text-lg font-semibold">
              Фильтры
            </span>
          </div>
        </AccordionTrigger>

        <AccordionContent>
          <div className="rounded-b-2xl border border-slate-200 bg-white">
            <div className="p-4 space-y-4">
              {children}
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
