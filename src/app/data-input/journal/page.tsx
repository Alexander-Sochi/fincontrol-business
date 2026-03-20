"use client";

import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import TransactionLog from "./TransactionLog/TransactionLog";

export default function Journal() {
  return (
    <div>
      <div className="mb-4 flex justify-end">
        <InstructionsButton href="/knowledge-base/data-input" />
      </div>
      <TransactionLog />
    </div>
  );
}
