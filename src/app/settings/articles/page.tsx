"use client";

import { useState } from "react";
import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card } from "@/components/ui/card";
import { BookCopy, Blocks, FolderTree, Sparkles } from "lucide-react";
import Section from "./Section/Section";
import { BUTTONS, type ArticlesButton, ButtonsValues } from "./data/buttons";

export default function ArticlesSettings() {
  const [activeButton, setActiveButton] = useState<ArticlesButton>(BUTTONS[0]);

  const handleButtonClick = (value: ButtonsValues) => {
    const btn = BUTTONS.find((button) => button.value === value);
    if (btn) setActiveButton(btn);
  };

  return (
    <div className="space-y-6 pb-12 pt-6">
      <div className="flex justify-end">
        <InstructionsButton />
      </div>

      <ReportHero
        eyebrow="Статьи и справочники"
        title="Настройки статей"
        description="Управляйте статьями ДДС, счетами, контрагентами и другими справочниками компании в одном разделе."
        pills={
          <>
            <ReportPill
              icon={<FolderTree className="h-4 w-4" />}
              label={`Разделов: ${BUTTONS.length}`}
            />
            <ReportPill
              icon={<Sparkles className="h-4 w-4" />}
              label={`Активный: ${activeButton.buttonName}`}
              accent="blue"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Справочники"
          value="6"
          description="Ключевые списки и классификаторы для финансового учета."
          icon={<BookCopy className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Активный раздел"
          value={activeButton.buttonName}
          description="Текущий блок, в котором вы работаете прямо сейчас."
          icon={<Blocks className="h-5 w-5" />}
          tone="amber"
        />
        <ReportMetricCard
          label="Структура данных"
          value="Единая"
          description="Все статьи и справочники собраны в одном административном контуре."
          icon={<FolderTree className="h-5 w-5" />}
          tone="emerald"
        />
      </ReportMetricsGrid>

      <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
        <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
              Навигация по разделам
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Выберите блок настроек
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Переключайтесь между счетами, статьями ДДС, направлениями,
              контрагентами и налоговыми ставками без переходов по разным
              экранам.
            </p>
          </div>
        </div>

        <div className="bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(241,245,249,0.66))] p-4 sm:p-6">
          <RadioGroup
            value={activeButton.value}
            onValueChange={(value) => handleButtonClick(value as ButtonsValues)}
            className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3"
          >
            {BUTTONS.map((button) => {
              const isActive = activeButton.value === button.value;

              return (
                <Label
                  key={button.id}
                  htmlFor={button.value}
                  className={`group flex cursor-pointer items-center gap-3 rounded-[24px] border px-4 py-4 transition ${
                    isActive
                      ? "border-blue-200 bg-white text-slate-950 shadow-[0_20px_50px_-36px_rgba(59,130,246,0.45)] ring-1 ring-blue-100"
                      : "border-white/80 bg-white/85 text-slate-600 shadow-sm hover:border-slate-200 hover:text-slate-900"
                  }`}
                >
                  <RadioGroupItem
                    value={button.value}
                    id={button.value}
                    className="border-slate-300 text-blue-600"
                  />
                  <span className="text-sm font-medium leading-6">
                    {button.buttonName}
                  </span>
                </Label>
              );
            })}
          </RadioGroup>
        </div>
      </Card>

      <Section activeButton={activeButton} />
    </div>
  );
}
