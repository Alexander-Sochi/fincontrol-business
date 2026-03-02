"use client";

import ABC from "./ABC/ABC"
import Heading from "@/components/Heading/Heading";
import InstructionsButton from "@/components/Buttons/Instructions/Instructions";

export default function abc() {
  return (
    <div>
      <div className="flex items-baseline gap-5 flex-col sm:flex-row md:flex-row lg:flex-row">
        <Heading text="ABC" headingLvl={2} />
        <InstructionsButton />
      </div>
      <ABC />
    </div>
  );
}
