import React from "react";
import { CalendarX } from "lucide-react";

type EmptyStateProps = {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  height?: string;
};

export default function EmptyState({
  title = "Нет данных",
  description = "Попробуйте изменить фильтры или параметры",
  icon,
  height = "h-[280px]",
}: EmptyStateProps) {
  return (
    <div
      className={`
        relative ${height}
        rounded-2xl
        border border-slate-200
        bg-slate-50
        shadow-sm
        flex items-center justify-center
      `}
    >
      <div className="flex flex-col items-center text-center px-6">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-500">
          {icon ?? <CalendarX className="h-5 w-5" />}
        </div>

        <div className="text-base font-semibold text-slate-800">
          {title}
        </div>

        <div className="mt-1 text-sm text-slate-500 max-w-sm">
          {description}
        </div>
      </div>
    </div>
  );
}
