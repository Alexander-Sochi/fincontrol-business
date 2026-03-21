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
    <div className="h-full rounded-[18px] border border-slate-200/80 bg-white px-3 py-3 shadow-[0_16px_36px_-30px_rgba(15,23,42,0.22)] 2xl:rounded-[22px] 2xl:px-4 2xl:py-4">
      <div className="flex h-full flex-col justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700 xl:text-[11px]">
            {icon ?? <LayoutGrid className="h-3.5 w-3.5" />}
            Формат отчета ДДС
          </div>
          <div className="mt-2.5">
            <div className="text-[13px] font-semibold text-slate-900 xl:text-sm">
              Выберите режим отчета
            </div>
            <div className="text-[12px] leading-5 text-slate-500">
              Месячный режим подходит для детализации, квартальный для быстрого
              обзора на ноутбуке.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {options.map((option) => {
            const isActive = option.id === activeId;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange(option.id)}
                className={`inline-flex h-[36px] items-center rounded-xl border px-4 text-[12px] font-semibold transition ${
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
