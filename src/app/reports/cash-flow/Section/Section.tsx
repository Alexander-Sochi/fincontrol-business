import Heading from "@/components/Heading/Heading";
import { ArticlesButton } from "../data/buttons";
import DDS from "@/components/Tables/DDS/DDS";
import DDSQuarterly from "@/components/Tables/DDS/DDSQuarterly";
export default function Section({
  activeButton,
}: {
  activeButton: ArticlesButton;
}) {
  return (
    <>
      <Heading text={activeButton.buttonName} headingLvl={3} />
      {activeButton.id === 1 && <DDS />}
      {activeButton.id === 2 && <DDSQuarterly />}
    </>
  );
}