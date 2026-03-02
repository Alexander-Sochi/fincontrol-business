"use state";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CustomSelect({
  label,
  options,
  onSelectChange,
}: {
  label: string;
  options: string[];
  onSelectChange: (label: string, selectedValue: string) => void;
}) {
  const [selectedOption, setSelectedOption] = useState(options[0]);
  const handleChange = (value: string) => {
    setSelectedOption(value);
    onSelectChange(label, value);
  };

  return (
    <div className="h-[72px] w-min min-w-44 rounded-2xl bg-white px-3.5 py-2.5">
      <div className="mb-1 text-gray-500">{label}</div>
      <Select
        defaultValue={options[0]}
        value={selectedOption}
        onValueChange={handleChange}
      >
        <SelectTrigger className="h-fit border-none py-1 pl-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((el) => (
              <SelectItem key={el} value={el}>
                {el}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
