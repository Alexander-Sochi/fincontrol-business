import Heading from "@/components/Heading/Heading";
import { Card } from "@/components/ui/card";
import { ArticlesButton } from "../data/buttons";
import DirectionList from "@/app/settings/articles/Section/DirectionList/DirectionList";
import DDSDirectory from "./DDSDirectory/DDSDirectory";
import AccountBalances from "./AccountsInformation/AccountsInformation";
import Handbooks from "./Handbooks/Handbook";
import TaxRate from "./TaxRate/TaxRate";
import Contractors from "./Contractors/Contractors";

export default function Section({
  activeButton,
}: {
  activeButton: ArticlesButton;
}) {
  return (
    <>
      <Heading text={activeButton.buttonName} headingLvl={3} />
      {/* <div className="my-5">{children}</div> */}
      {activeButton.id === 1 ? (
        <Handbooks />
      ) : (
        <Card className={`overflow-auto rounded-3xl bg-white p-4 scrollbar-hide`}>
          {activeButton.id === 2 && <AccountBalances />}
          {activeButton.id === 3 && <DDSDirectory />}
          {activeButton.id === 4 && <DirectionList />}
          {activeButton.id === 5 && <Contractors />}
          {activeButton.id === 6 && <TaxRate />}
        </Card>
      )}
    </>
  );
}
