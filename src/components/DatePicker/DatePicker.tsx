"use client";

import { useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import type { Matcher } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatDisplayDate } from "@/lib/date";

export interface DatePickerProps {
  field: {
    value: Date | null | undefined;
    onChange: (date: Date | null) => void;
  };
  buttonClassName?: string;
  popoverClassName?: string;
  placeholder?: string;
  disabled?: boolean | Matcher | Matcher[];
  id?: string;
  "aria-label"?: string;
}

export default function DatePicker({
  field,
  buttonClassName,
  popoverClassName,
  placeholder = "Выберите дату",
  disabled,
  id,
  "aria-label": ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          id={id}
          aria-label={ariaLabel}
          disabled={disabled === true}
          className={cn(
            "h-10 w-full justify-between rounded-xl border-slate-200 bg-white px-3 text-left text-sm font-normal text-slate-900 shadow-sm hover:border-blue-200 hover:bg-blue-50/60 focus-visible:ring-2 focus-visible:ring-blue-500 disabled:bg-slate-50 sm:w-[160px]",
            buttonClassName,
          )}
        >
          {field.value ? (
            formatDisplayDate(field.value)
          ) : (
            <span className="text-slate-400">{placeholder}</span>
          )}
          <CalendarIcon className="h-4 w-4 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className={cn(
          "w-auto max-w-[calc(100vw-1rem)] rounded-2xl border-slate-200 bg-white p-0 shadow-[0_24px_60px_-32px_rgba(15,23,42,0.38)]",
          popoverClassName,
        )}
      >
        <Calendar
          mode="single"
          selected={field.value ?? undefined}
          defaultMonth={field.value ?? undefined}
          onSelect={(date) => {
            field.onChange(date ?? null);
            if (date) setOpen(false);
          }}
          disabled={disabled === true ? undefined : disabled}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
