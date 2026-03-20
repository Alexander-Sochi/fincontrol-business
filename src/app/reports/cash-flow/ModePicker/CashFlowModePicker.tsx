"use client";

import { LayoutGrid } from "lucide-react";
import type { ReactNode } from "react";

export interface CashFlowModeOption {
  id: number;
  label: string;
  description?: string;
}

interface CashFlowModePickerProps {
  options: CashFlowModeOption[];
  activeId: number;
  onChange: (id: number) => void;
  icon?: ReactNode;
}

export default function CashFlowModePicker({
  options,
  activeId,
  onChange,
  icon,
}: CashFlowModePickerProps) {
  return (
    <div className="h-full rounded-[24px] border border-slate-200/80 bg-white px-4 py-4 shadow-[0_16px_36px_-30px_rgba(15,23,42,0.22)]">
      <div className="flex h-full flex-col justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {icon ?? <LayoutGrid className="h-4 w-4" />}
            Формат отчета ДДС
          </div>
          <div className="mt-3">
            <div className="text-base font-semibold text-slate-900">
              Выберите режим отчета
            </div>
            <div className="text-sm text-slate-500">
              Месячный для детализации, квартальный для быстрого обзора.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const isActive = option.id === activeId;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange(option.id)}
                className={`inline-flex h-11 items-center rounded-2xl border px-5 text-sm font-semibold transition ${
                  isActive
                    ? "border-blue-600 bg-blue-600 text-white shadow-[0_14px_30px_-20px_rgba(37,99,235,0.9)]"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
