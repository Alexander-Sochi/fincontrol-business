"use client";

import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import ProfitAndLoss from "./ProfitAndLoss/ProfitAndLoss";

export default function ProfitAndLossPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <InstructionsButton href="/knowledge-base/reports" />
      </div>

      <ProfitAndLoss />
    </div>
  );
}
