"use client";

import React from "react";

type InfoCardsProps = {
  data: Record<string, string | number | React.ReactNode>[];
};

export default function InfoCards({ data }: InfoCardsProps) {
  if (!data.length) {
    return (
      <div className="rounded-2xl border border-dashed p-6 text-center text-slate-400">
        Нет данных
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {data.map((item, index) => {
        const [label, value] = Object.values(item);

        return (
          <div
            key={index}
            className="group rounded-2xl border bg-slate-50 p-5 transition hover:bg-white hover:shadow-md"
          >
            <div className="text-sm text-slate-500">{label}</div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {value}
            </div>
          </div>
        );
      })}
    </div>
  );
}
