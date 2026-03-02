"use client";

import ProfitAndLoss from "./ProfitAndLoss/ProfitAndLoss";
import Heading from "@/components/Heading/Heading";
import InstructionsButton from "@/components/Buttons/Instructions/Instructions";

export default function abc() {
  return (
    <div className="space-y-6">
      <div
        className="
          flex flex-col gap-4
          sm:flex-row sm:items-center sm:justify-between
        "
      >
        <div className="flex items-baseline gap-4">
          <Heading text="ОПиУ" headingLvl={2} />
          <InstructionsButton />
        </div>
      </div>

      <div
        className="
          rounded-2xl
          border border-slate-200
          bg-white
          shadow-sm
          overflow-hidden
        "
      >
        <ProfitAndLoss />
      </div>
    </div>
  );
}
