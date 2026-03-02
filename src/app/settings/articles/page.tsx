"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useState } from "react";
import Section from "./Section/Section";
import { BUTTONS, ArticlesButton, ButtonsValues } from "./data/buttons";

export default function ArticlesSettings() {
  const [activeButton, setActiveButton] = useState<ArticlesButton>(BUTTONS[0]);

  const handleButtonClick = (value: ButtonsValues) => {
    const btn = BUTTONS.find((btn) => btn.value === value);
    if (btn) setActiveButton(btn);
  };

  return (
    <div className="pt-[50px]">
      <RadioGroup
        defaultValue={ButtonsValues.initialAccountBalances}
        onValueChange={handleButtonClick}
        className="flex flex-wrap items-center gap-2.5"
      >
        {BUTTONS.map((button) => (
          <div
            key={button.id}
            onClick={() => handleButtonClick(button.value)}
            className={`${activeButton === button ? "text-primary shadow-lg" : ""} flex cursor-pointer items-center space-x-2 rounded-3xl bg-white px-7 py-5`}
          >
            <RadioGroupItem
              value={button.value}
              id={button.value}
              checked={activeButton === button}
              className={activeButton === button ? "" : "hidden"}
            />
            <Label htmlFor={button.value} className="cursor-pointer">
              {button.buttonName}
            </Label>
          </div>
        ))}
      </RadioGroup>
      <div className="mt-12">
        <Section activeButton={activeButton} />
      </div>
    </div>
  );
}
