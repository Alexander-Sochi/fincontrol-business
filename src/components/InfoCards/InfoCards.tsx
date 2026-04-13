"use client";

import type { ReactNode } from "react";

type InfoCardItem = {
  name: ReactNode;
  value: ReactNode;
};

type InfoCardsProps = {
  data: InfoCardItem[];
};

export default function InfoCards({ data }: InfoCardsProps) {
  if (!data.length) {
    return (
      <div className="rounded-[24px] border border-dashed border-slate-300 bg-slate-50/80 p-8 text-center text-sm text-slate-500">
        Данные тарифа появятся после загрузки профиля
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {data.map((item, index) => (
        <div
          key={`${String(item.name)}-${index}`}
          className="relative overflow-hidden rounded-[24px] border border-slate-200 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.96))] p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.22)]"
        >
          <div className="pointer-events-none absolute right-0 top-0 h-16 w-16 rounded-full bg-blue-100/50 blur-2xl" />

          <div className="relative flex h-full flex-col items-center text-center">
            <div className="inline-flex max-w-full items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap text-slate-500">
              {item.name}
            </div>

            <div className="mt-5 w-full text-[1rem] font-semibold leading-tight tracking-tight text-slate-950 sm:text-[1.08rem]">
              {item.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
