"use client";

import { useState } from "react";
import { Check, Copy, Inbox, MailCheck, Settings2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const EMAIL = "AlexanderNerse@yandex.com";

const steps = [
  {
    id: "1",
    icon: MailCheck,
    title: "Скопируйте email",
    description:
      "Отправляйте банковские выписки на этот адрес и загружайте операции без ручного импорта.",
    accent: "bg-blue-600",
  },
  {
    id: "2",
    icon: Settings2,
    title: "Настройте банк",
    description:
      "Включите автоматическую отправку выписок на email из настроек интернет-банка.",
    accent: "bg-indigo-600",
  },
  {
    id: "3",
    icon: Inbox,
    title: "Получайте операции",
    description:
      "Как только письмо с выпиской поступит, операции появятся в системе автоматически.",
    accent: "bg-emerald-600",
  },
];

export default function EmailStatementIntegration() {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(EMAIL);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = EMAIL;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Не удалось скопировать email для выписок", error);
    }
  };

  return (
    <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
      <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <Badge className="rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-emerald-700">
              Импорт выписок
            </Badge>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Автоматическая загрузка выписок
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Получайте банковские операции по email и сразу отправляйте их в
              журнал операций компании.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Автоимпорт активен
          </div>
        </div>
      </div>

      <div className="space-y-6 bg-[linear-gradient(180deg,rgba(248,250,252,0.9),rgba(241,245,249,0.64))] p-4 sm:p-6">
        <div className="grid gap-4 2xl:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.id}
                className="rounded-[28px] border border-white/80 bg-white/90 p-5 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.24)]"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl text-white ${step.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
                      Шаг {step.id}
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900">
                      {step.title}
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-600">
                  {step.description}
                </p>

                {step.id === "1" ? (
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="break-all rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-700">
                      {EMAIL}
                    </div>
                    <Button
                      type="button"
                      onClick={copyEmail}
                      className="h-11 w-full rounded-2xl px-4 sm:w-auto"
                    >
                      {copied ? (
                        <>
                          <Check className="mr-2 h-4 w-4" />
                          Скопировано
                        </>
                      ) : (
                        <>
                          <Copy className="mr-2 h-4 w-4" />
                          Копировать
                        </>
                      )}
                    </Button>
                  </div>
                ) : null}

                {step.id === "2" ? (
                  <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                      TXT
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                      XLS
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                      CSV
                    </span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="rounded-[30px] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_50px_-38px_rgba(15,23,42,0.24)]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
                <Upload className="h-4 w-4" />
                Ручная загрузка
              </div>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
                Загрузите выписку вручную
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Перетащите файл банковской выписки или выберите его вручную,
                если хотите загрузить операции сразу.
              </p>
            </div>

            <div className="w-full rounded-[28px] border-2 border-dashed border-slate-300 bg-slate-50 px-8 py-7 text-center transition hover:border-blue-400 hover:bg-blue-50/50 lg:w-auto">
              <Upload className="mx-auto h-8 w-8 text-blue-600" />
              <div className="mt-3 text-sm font-semibold text-slate-900">
                Выбрать файл выписки
              </div>
              <div className="mt-1 text-xs text-slate-500">
                XLS, CSV или TXT
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
