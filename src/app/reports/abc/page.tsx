"use client";

import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import ABC from "./ABC/ABC";

export default function ABCPage() {
  return (
    <div className="space-y-6 pb-12 pt-6">
      <div className="flex justify-end">
        <InstructionsButton href="/knowledge-base/reports" />
      </div>

      <ABC />
    </div>
  );
}
