"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { ReactNode } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  Clock,
  Calendar as CalendarIcon,
  Save,
  Loader2,
  Settings2,
} from "lucide-react";

/* ========================= */
interface SettingRowProps {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}

export default function AdvancedSettings() {
  const [timezone, setTimezone] = useState("UTC+3");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch("/api/advancedSettings");
        if (!response.ok) throw new Error();

        const data = await response.json();

        setTimezone(data.TimeZone ? `UTC${data.TimeZone}` : "UTC+3");

        if (data.ReportStartDate) {
          setStartDate(new Date(data.ReportStartDate));
        }
      } catch {
        toast.error("Не удалось загрузить настройки");
      } finally {
        setInitialLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      await fetch("/api/advancedSettings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportStartDate: startDate ? startDate.toISOString() : null,
          timeZone: timezone.replace("UTC", ""),
        }),
      });

      toast.success("Настройки сохранены");
    } catch {
      toast.error("Ошибка при сохранении");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-50 to-zinc-100 px-4 py-12">
      <div className="mx-auto max-w-3xl space-y-8">

        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-[#2563eb] p-3 text-white shadow-sm">
            <Settings2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold text-zinc-900">
              Расширенные настройки
            </h1>
            <p className="text-sm text-zinc-500">
              Глобальные параметры системы и отчётности
            </p>
          </div>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="divide-y divide-zinc-100">

            {/* Timezone */}
            <SettingRow
              icon={<Clock className="h-5 w-5" />}
              title="Часовой пояс отчетов"
              description="Влияет на расчет дат и границ отчетов из маркетплейсов"
            >
              {initialLoading ? (
                <Skeleton />
              ) : (
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger className="w-56">
                    <SelectValue placeholder="Выберите часовой пояс" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="UTC+2">Калининград (UTC+2)</SelectItem>
                    <SelectItem value="UTC+3">Москва (UTC+3)</SelectItem>
                    <SelectItem value="UTC+4">Самара (UTC+4)</SelectItem>
                    <SelectItem value="UTC+5">Екатеринбург (UTC+5)</SelectItem>
                    <SelectItem value="UTC+6">Омск (UTC+6)</SelectItem>
                    <SelectItem value="UTC+7">Новосибирск (UTC+7)</SelectItem>
                    <SelectItem value="UTC+8">Иркутск (UTC+8)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </SettingRow>

            {/* Start Date */}
            <SettingRow
              icon={<CalendarIcon className="h-5 w-5" />}
              title="Дата начала загрузки отчетов"
              description="С какой даты система начнет получать отчеты из маркетплейсов"
            >
              {initialLoading ? (
                <Skeleton />
              ) : (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-56 justify-between text-left font-normal"
                    >
                      {startDate ? (
                        format(startDate, "dd.MM.yyyy", { locale: ru })
                      ) : (
                        <span className="text-zinc-400">Выберите дату</span>
                      )}
                      <CalendarIcon className="h-4 w-4 opacity-60" />
                    </Button>
                  </PopoverTrigger>

                 <PopoverContent align="start" className="p-0">
                 <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={setStartDate}
                  locale={ru}
                  initialFocus
                  fixedWeeks={false}
                  className="w-[280px]"
                />

                </PopoverContent>


                </Popover>
              )}
            </SettingRow>

          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={loading || initialLoading}
            className="
              inline-flex items-center gap-2 rounded-xl
              bg-[rgb(34,197,94)] px-6 py-3
              text-sm font-semibold text-white shadow
              hover:bg-[rgb(22,163,74)]
              active:scale-[0.98]
              disabled:opacity-50
            "
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Сохранение…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Сохранить
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}

/* ===== Helpers ===== */

function SettingRow({
  icon,
  title,
  description,
  children,
}: SettingRowProps) {
  return (
    <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-4">
        <div className="mt-1 text-[#2563eb]">{icon}</div>
        <div>
          <p className="text-sm font-medium text-zinc-900">{title}</p>
          <p className="text-sm text-zinc-500">{description}</p>
        </div>
      </div>

      <div className="w-full sm:w-56 sm:flex sm:justify-end">
        {children}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="h-10 w-full animate-pulse rounded-lg bg-zinc-100" />
  );
}
