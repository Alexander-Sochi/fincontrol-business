"use client";

import { useMemo, useState } from "react";
import { CalendarRange, Layers } from "lucide-react";
import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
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

      <Section
        activeButton={activeButton}
        onModeChange={(button) => setActiveButton(button)}
      />
    </div>
  );
}
