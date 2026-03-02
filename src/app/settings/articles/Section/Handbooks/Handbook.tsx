import Heading from "@/components/Heading/Heading";
import { Card } from "@/components/ui/card";
import DDSDirectory from "../DDSDirectory/DDSDirectory";
import DirectionList from "../DirectionList/DirectionList";
import AccountBalances from "../AccountsInformation/AccountsInformation";
import Contractors from "../Contractors/Contractors";
import TaxRate from "../TaxRate/TaxRate";

export default function Handbooks() {
  return (
    <>
      <Card className={`overflow-auto rounded-3xl bg-white p-4 scrollbar-hide mb-8`}>
        <Heading text={"Информация по счетам"} headingLvl={3} />
        <AccountBalances />
      </Card>

      <Card className={`overflow-auto rounded-3xl bg-white p-4 scrollbar-hide mb-8`}>
        <Heading text={"Список категорий ДДС"} headingLvl={3} />
        <DDSDirectory />
      </Card>

      <Card className={`overflow-auto rounded-3xl bg-white p-4 scrollbar-hide mb-8`}>
        <Heading text={"Список направлений"} headingLvl={3} />
          <DirectionList />
      </Card>

      <Card className={`overflow-auto rounded-3xl bg-white p-4 scrollbar-hide mb-8`}>
        <Heading text={"Список контрагентов"} headingLvl={3} />
        <Contractors />
      </Card>

      <Card className={`overflow-auto rounded-3xl bg-white p-4 scrollbar-hide mb-8`}>
        <Heading text={"Налоговая ставка"} headingLvl={3} />
        <TaxRate />
      </Card>
    </>
  );
}