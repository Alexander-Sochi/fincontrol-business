"use client";

import * as React from "react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DatePickerProps {
  field: {
    value: Date | null;
    onChange: (date: Date | null) => void;
  };
}

export default function DatePicker({ field }: DatePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between rounded-3xl text-left font-normal sm:w-[160px]"
        >
          {field.value ? (
            format(field.value, "dd.MM.yyyy", { locale: ru })
          ) : (
            <span className="text-gray-400">Выберите дату</span>
          )}
          <CalendarIcon className="h-4 w-4 opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-auto max-w-[calc(100vw-2rem)] p-0">
        <Calendar
          mode="single"
          selected={field.value ?? undefined}
          onSelect={(date) => field.onChange(date ?? null)}
          locale={ru}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}