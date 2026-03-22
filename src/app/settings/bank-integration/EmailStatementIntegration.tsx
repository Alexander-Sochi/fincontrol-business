"use client";

import { useState } from "react";
import { Check, Copy, Inbox, MailCheck, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const EMAIL = "AlexanderNerse@yandex.com";

const TEXT = {
  badge: "\u0418\u043c\u043f\u043e\u0440\u0442 \u0432\u044b\u043f\u0438\u0441\u043e\u043a",
  title:
    "\u0410\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0447\u0435\u0441\u043a\u0430\u044f \u0437\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u0432\u044b\u043f\u0438\u0441\u043e\u043a",
  description:
    "\u041f\u043e\u043b\u0443\u0447\u0430\u0439\u0442\u0435 \u0431\u0430\u043d\u043a\u043e\u0432\u0441\u043a\u0438\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438 \u043f\u043e email \u0438 \u0441\u0440\u0430\u0437\u0443 \u043e\u0442\u043f\u0440\u0430\u0432\u043b\u044f\u0439\u0442\u0435 \u0438\u0445 \u0432 \u0436\u0443\u0440\u043d\u0430\u043b \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0439 \u043a\u043e\u043c\u043f\u0430\u043d\u0438\u0438.",
  active: "\u0410\u0432\u0442\u043e\u0438\u043c\u043f\u043e\u0440\u0442 \u0430\u043a\u0442\u0438\u0432\u0435\u043d",
  step: "\u0428\u0430\u0433",
  copied: "\u0421\u043a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u043d\u043e",
  copy: "\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c",
  copyError:
    "\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0441\u043a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c email \u0434\u043b\u044f \u0432\u044b\u043f\u0438\u0441\u043e\u043a",
} as const;

const steps = [
  {
    id: "1",
    icon: MailCheck,
    title: "\u0421\u043a\u043e\u043f\u0438\u0440\u0443\u0439\u0442\u0435 email",
    description:
      "\u041e\u0442\u043f\u0440\u0430\u0432\u043b\u044f\u0439\u0442\u0435 \u0431\u0430\u043d\u043a\u043e\u0432\u0441\u043a\u0438\u0435 \u0432\u044b\u043f\u0438\u0441\u043a\u0438 \u043d\u0430 \u044d\u0442\u043e\u0442 \u0430\u0434\u0440\u0435\u0441 \u0438 \u0437\u0430\u0433\u0440\u0443\u0436\u0430\u0439\u0442\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438 \u0431\u0435\u0437 \u0440\u0443\u0447\u043d\u043e\u0433\u043e \u0438\u043c\u043f\u043e\u0440\u0442\u0430.",
    accent: "bg-blue-600",
  },
  {
    id: "2",
    icon: Settings2,
    title: "\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u0442\u0435 \u0431\u0430\u043d\u043a",
    description:
      "\u0412\u043a\u043b\u044e\u0447\u0438\u0442\u0435 \u0430\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0447\u0435\u0441\u043a\u0443\u044e \u043e\u0442\u043f\u0440\u0430\u0432\u043a\u0443 \u0432\u044b\u043f\u0438\u0441\u043e\u043a \u043d\u0430 email \u0438\u0437 \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043a \u0438\u043d\u0442\u0435\u0440\u043d\u0435\u0442-\u0431\u0430\u043d\u043a\u0430.",
    accent: "bg-indigo-600",
  },
  {
    id: "3",
    icon: Inbox,
    title: "\u041f\u043e\u043b\u0443\u0447\u0430\u0439\u0442\u0435 \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438",
    description:
      "\u041a\u0430\u043a \u0442\u043e\u043b\u044c\u043a\u043e \u043f\u0438\u0441\u044c\u043c\u043e \u0441 \u0432\u044b\u043f\u0438\u0441\u043a\u043e\u0439 \u043f\u043e\u0441\u0442\u0443\u043f\u0438\u0442, \u043e\u043f\u0435\u0440\u0430\u0446\u0438\u0438 \u043f\u043e\u044f\u0432\u044f\u0442\u0441\u044f \u0432 \u0441\u0438\u0441\u0442\u0435\u043c\u0435 \u0430\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0447\u0435\u0441\u043a\u0438.",
    accent: "bg-emerald-600",
  },
] as const;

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
      console.error(TEXT.copyError, error);
    }
  };

  return (
    <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
      <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <Badge className="rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-emerald-700">
              {TEXT.badge}
            </Badge>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              {TEXT.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {TEXT.description}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {TEXT.active}
          </div>
        </div>
      </div>

      <div className="bg-[linear-gradient(180deg,rgba(248,250,252,0.9),rgba(241,245,249,0.64))] p-4 sm:p-6">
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
                      {TEXT.step} {step.id}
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
                          {TEXT.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="mr-2 h-4 w-4" />
                          {TEXT.copy}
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
      </div>
    </Card>
  );
}
