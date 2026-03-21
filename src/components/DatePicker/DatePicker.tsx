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
import { cn } from "@/lib/utils";

interface DatePickerProps {
  field: {
    value: Date | null;
    onChange: (date: Date | null) => void;
  };
  buttonClassName?: string;
  popoverClassName?: string;
}

export default function DatePicker({
  field,
  buttonClassName,
  popoverClassName,
}: DatePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "h-[34px] w-full justify-between rounded-xl px-3 text-left text-[12px] font-normal sm:w-[132px]",
            buttonClassName,
          )}
        >
          {field.value ? (
            format(field.value, "dd.MM.yyyy", { locale: ru })
          ) : (
            <span className="text-gray-400">Выберите дату</span>
          )}
          <CalendarIcon className="h-4 w-4 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className={cn(
          "w-auto max-w-[calc(100vw-2rem)] rounded-[20px] p-0",
          popoverClassName,
        )}
      >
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
