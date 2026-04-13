"use client";

import Link from "next/link";
import { ArrowRight, CalendarX } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function DDSReportEmptyState() {
  return (
    <div className="rounded-[20px] border border-dashed border-slate-200/80 bg-[radial-gradient(circle_at_top,rgba(37,99,235,0.12),transparent_48%),linear-gradient(180deg,rgba(248,250,252,1),rgba(255,255,255,1))] px-6 py-12">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-white text-blue-600 shadow-sm">
          <CalendarX className="h-6 w-6" />
        </div>

        <h3 className="text-lg font-semibold text-slate-900">
          За выбранный период нет данных ДДС
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Похоже, за этот год еще нет операций с заполненными статьями ДДС.
          Укажите статьи в журнале операций, и отчет построится автоматически.
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button asChild className="rounded-2xl px-4">
            <Link href="/data-input/journal">
              Перейти в журнал операций
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <p className="mt-3 text-xs text-slate-400">
          Если операции уже внесены, проверьте период, счет и заполнение статьи
          ДДС.
        </p>
      </div>
    </div>
  );
}
