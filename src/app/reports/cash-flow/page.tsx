"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarRange, Layers, Sparkles } from "lucide-react";
import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import { Button } from "@/components/ui/button";
import {
  ReportHero,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { BUTTONS, type ArticlesButton, ButtonsValues } from "./data/buttons";
import Section from "./Section/Section";

const REPORT_MODE_META: Record<
  ButtonsValues,
  {
    label: string;
    description: string;
  }
> = {
  [ButtonsValues.monthlyCashFlow]: {
    label: "Месячный отчет",
    description:
      "Все движение денег компании по статьям, счетам и периодам в одном отчете.",
  },
  [ButtonsValues.quarterlyCashFlow]: {
    label: "Квартальный отчет",
    description:
      "Квартальный срез движения денег для быстрого и ясного обзора.",
  },
};

export default function CashFlowPage() {
  const [activeButton, setActiveButton] = useState<ArticlesButton>(BUTTONS[0]);

  const activeMeta = useMemo(
    () => REPORT_MODE_META[activeButton.value],
    [activeButton.value],
  );
  const assistantQuery = new URLSearchParams({
    context: "cash-flow",
    viewMode:
      activeButton.value === ButtonsValues.quarterlyCashFlow
        ? "quarterly"
        : "monthly",
  }).toString();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <InstructionsButton href="/knowledge-base/reports" />
      </div>

      <ReportHero
        eyebrow="Отчет ДДС"
        title="Движение денежных средств"
        description={activeMeta.description}
        pills={
          <>
            <ReportPill
              icon={<CalendarRange className="h-4 w-4" />}
              label={`Режим: ${activeMeta.label}`}
            />
            <ReportPill
              icon={<Layers className="h-4 w-4" />}
              label={`Срезы: ${BUTTONS.length}`}
              accent="blue"
            />
          </>
        }
      />

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          asChild
          variant="outline"
          className="h-10 rounded-2xl border-blue-200 bg-white/80 text-blue-900 shadow-sm hover:bg-blue-50 hover:text-blue-950"
        >
          <Link href={`/ai-financier?${assistantQuery}`}>
            <Sparkles className="mr-2 h-4 w-4" />
            Спросить AI по ДДС
          </Link>
        </Button>
      </div>

      <Section
        activeButton={activeButton}
        onModeChange={(button) => setActiveButton(button)}
      />
    </div>
  );
}
