import React from "react";
import { CalendarDays, AlertCircle, Clock, Zap } from "lucide-react"; 

type TariffProps = {
  date: Date;
  licenseTypeName?: string | null;
};

export default function Tariff({ date, licenseTypeName }: TariffProps) {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  const daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));

  const isExpired = daysLeft < 0;
  const isSoon = daysLeft >= 0 && daysLeft <= 7;

  const formattedDate = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);

  const getStatusConfig = () => {
    if (isExpired) return {
      color: "text-red-400",
      bg: "bg-red-500/10",
      border: "border-red-500/20",
      bar: "bg-red-500",
      icon: AlertCircle,
      label: "Срок истек",
      shadow: "shadow-red-500/10"
    };
    if (isSoon) return {
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      bar: "bg-amber-500",
      icon: Clock,
      label: "Скоро истекает",
      shadow: "shadow-amber-500/10"
    };
    return {
      color: "text-blue-400",
      bg: "bg-[#2563eb]/10",
      border: "border-[#2563eb]/20",
      bar: "bg-[#2563eb]", 
      icon: Zap,
      label: "Активен",
      shadow: "shadow-blue-500/10"
    };
  };

  const config = getStatusConfig();
  const StatusIcon = config.icon;

  const totalDays = 30;
  const progressPercent = isExpired ? 0 : Math.min(100, Math.max(0, (daysLeft / totalDays) * 100));

  return (
    <div className={`
      group relative w-full max-w-md overflow-hidden rounded-2xl border p-4
      transition-all duration-300 hover:shadow-lg backdrop-blur-md
      ${config.border} ${config.shadow} bg-white/5
    `}>
      <div className={`absolute -right-4 -top-4 h-24 w-24 rounded-full blur-3xl opacity-20 ${config.bg}`} />

      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${config.border} ${config.bg} ${config.color}`}>
              <StatusIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white/90">
                {licenseTypeName ?? "Базовый тариф"}
              </h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`h-1.5 w-1.5 rounded-full ${config.bar}`} />
                <span className={`text-[11px] font-bold uppercase tracking-wider opacity-80 ${config.color}`}>
                  {config.label}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 py-1">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Осталось</span>
            <span className={`text-lg font-black tracking-tight ${isExpired ? 'text-gray-500' : 'text-white'}`}>
              {isExpired ? "0 дней" : `${daysLeft} ${getDayDeclension(daysLeft)}`}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Действует до</span>
            <div className="flex items-center gap-1.5 text-sm font-medium text-white/80">
              <CalendarDays className="h-3.5 w-3.5 text-gray-500" />
              {formattedDate}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="relative h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className={`absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ease-out ${config.bar}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function getDayDeclension(number: number) {
  const titles = ["день", "дня", "дней"];
  const cases = [2, 0, 1, 1, 1, 2];
  return titles[
    (number % 100 > 4 && number % 100 < 20) 
      ? 2 
      : cases[(number % 10 < 5) ? number % 10 : 5]
  ];
}