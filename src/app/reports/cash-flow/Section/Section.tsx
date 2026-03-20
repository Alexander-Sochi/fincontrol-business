import DDSTable from "@/components/Tables/DDS/DDSTable";
import DDSQuarterly from "@/components/Tables/DDS/DDSQuarterlyTable";
import type { ReactNode } from "react";
import { BUTTONS, type ArticlesButton } from "../data/buttons";
import CashFlowModePicker from "../ModePicker/CashFlowModePicker";

export default function Section({
  activeButton,
  onModeChange,
}: {
  activeButton: ArticlesButton;
  onModeChange: (button: ArticlesButton) => void;
}) {
  const modeSelector: ReactNode = (
    <CashFlowModePicker
      activeId={activeButton.id}
      options={BUTTONS.map((button) => ({
        id: button.id,
        label: button.id === 1 ? "Месячный" : "Квартальный",
      }))}
      onChange={(id) => {
        const nextButton = BUTTONS.find((button) => button.id === id);
        if (nextButton) {
          onModeChange(nextButton);
        }
      }}
    />
  );

  return (
    <>
      {activeButton.id === 1 && <DDSTable modeSelector={modeSelector} />}
      {activeButton.id === 2 && <DDSQuarterly modeSelector={modeSelector} />}
    </>
  );
}
