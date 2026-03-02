"use client";

import TransactionLog from "./TransactionLog/TransactionLog";
import Heading from "@/components/Heading/Heading";
import InstructionsButton from "@/components/Buttons/Instructions/Instructions";

export default function Journal() {
  return (
    <div>
      <div className="flex items-baseline gap-5 flex-col sm:flex-row md:flex-row lg:flex-row">
        <Heading text="Журнал операций" headingLvl={2} />
        <InstructionsButton />
      </div>
      <TransactionLog />
    </div>
  );
}
