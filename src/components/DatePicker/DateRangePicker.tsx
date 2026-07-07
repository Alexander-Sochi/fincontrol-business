"use client";

import { useState } from "react";
import { CalendarRange, X } from "lucide-react";
import type { DateRange, Matcher } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatDisplayDate } from "@/lib/date";
import { cn } from "@/lib/utils";

export interface DateRangePickerProps {
  value?: DateRange;
  onChange: (range: DateRange | undefined) => void;
  placeholder?: string;
  disabled?: boolean | Matcher | Matcher[];
  buttonClassName?: string;
  popoverClassName?: string;
  "aria-label"?: string;
}

export default function DateRangePicker({
  value,
  onChange,
  placeholder = "Выберите период",
  disabled,
  buttonClassName,
  popoverClassName,
  "aria-label": ariaLabel = "Выберите период",
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);

  const label = value?.from
    ? value.to
      ? `${formatDisplayDate(value.from)} — ${formatDisplayDate(value.to)}`
      : `${formatDisplayDate(value.from)} — …`
    : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={ariaLabel}
          disabled={disabled === true}
          className={cn(
            "h-10 w-full min-w-0 justify-between rounded-xl border-slate-200 bg-white px-3 text-left text-sm font-normal text-slate-900 shadow-sm hover:border-blue-200 hover:bg-blue-50/60 focus-visible:ring-2 focus-visible:ring-blue-500 disabled:bg-slate-50 sm:min-w-[250px]",
            buttonClassName,
          )}
        >
          <span className={cn("truncate", !value?.from && "text-slate-400")}>
            {label}
          </span>
          <CalendarRange className="ml-2 h-4 w-4 shrink-0 text-slate-500" />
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
          mode="range"
          selected={value}
          onSelect={(range) => {
            onChange(range);
            if (range?.from && range.to) setOpen(false);
          }}
          disabled={disabled === true ? undefined : disabled}
          defaultMonth={value?.from}
          initialFocus
        />
        <div className="flex items-center justify-between border-t border-slate-100 p-2">
          <span className="px-2 text-xs text-slate-500">
            {value?.from && !value.to ? "Выберите дату окончания" : "Пн — первый день недели"}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!value?.from}
            onClick={() => onChange(undefined)}
            className="h-8 rounded-lg px-2 text-xs text-slate-600 hover:bg-slate-100"
          >
            <X className="mr-1 h-3.5 w-3.5" />
            Сбросить
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
