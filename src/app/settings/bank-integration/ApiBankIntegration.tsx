"use client";

import { ArrowUpRight, Landmark, LockKeyhole, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const banks = [
  { name: "СберБанк", color: "bg-[#21a038]", shortName: "СБ" },
  { name: "Т-Банк", color: "bg-[#ffdd2d]", shortName: "Т", text: "text-black" },
  { name: "ВТБ", color: "bg-[#0039a6]", shortName: "ВТБ" },
  { name: "Альфа-Банк", color: "bg-[#ef3124]", shortName: "АБ" },
  { name: "Точка", color: "bg-[#7d4bb3]", shortName: "ТЧ" },
  {
    name: "Райффайзен",
    color: "bg-[#ffee00]",
    shortName: "РФ",
    text: "text-black",
  },
];

export default function ApiBankIntegration() {
  return (
    <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
      <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
              API-канал
            </Badge>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Интеграция через API
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Прямое подключение к банкам для синхронизации операций и остатков
              без ручной загрузки файлов.
            </p>
          </div>

          <Badge className="rounded-full border-amber-200 bg-amber-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-amber-700">
            Скоро
          </Badge>
        </div>
      </div>

      <div className="relative bg-[linear-gradient(180deg,rgba(248,250,252,0.9),rgba(241,245,249,0.66))] p-4 sm:p-6">
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-[2px]">
          <div className="rounded-[28px] border border-slate-200 bg-white/90 px-6 py-5 text-center shadow-[0_24px_60px_-40px_rgba(15,23,42,0.35)]">
            <div className="text-sm font-semibold text-slate-900">
              API-интеграции уже в разработке
            </div>
            <div className="mt-2 text-xs leading-5 text-slate-500">
              Скоро можно будет подключать банки напрямую и автоматически
              получать движения по счетам.
            </div>
          </div>
        </div>

        <div className="grid gap-4 opacity-60 md:grid-cols-2 2xl:grid-cols-3">
          {banks.map((bank) => (
            <div
              key={bank.name}
              className="rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xs font-black ${bank.color} ${bank.text ?? "text-white"}`}
                  >
                    {bank.shortName}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {bank.name}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                      <span className="h-2 w-2 rounded-full bg-slate-300" />
                      Скоро
                    </div>
                  </div>
                </div>

                <ArrowUpRight className="h-4 w-4 text-slate-300" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-slate-200 bg-slate-50/80 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
            <LockKeyhole className="h-4 w-4 text-blue-600" />
            OAuth
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            SSL
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
            <Landmark className="h-4 w-4 text-slate-600" />
            PSD2
          </div>
        </div>

        <div className="text-xs leading-5 text-slate-500">
          Подключения будут работать через защищенные банковские API с
          безопасной авторизацией и шифрованием.
        </div>
      </div>
    </Card>
  );
}
