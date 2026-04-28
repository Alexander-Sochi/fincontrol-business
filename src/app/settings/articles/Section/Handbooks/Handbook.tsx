import AccountBalances from "../AccountsInformation/AccountsInformation";
import Contractors from "../Contractors/Contractors";
import DDSDirectory from "../DDSDirectory/DDSDirectory";
import DirectionList from "../DirectionList/DirectionList";
import TaxRate from "../TaxRate/TaxRate";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const handbookSections = [
  {
    key: "accounts",
    badge: "Счета",
    title: "Информация по счетам",
    description:
      "База счетов для корректного отражения операций, остатков и финансовых отчетов.",
    content: <AccountBalances />,
  },
  {
    key: "dds",
    badge: "ДДС",
    title: "Список категорий ДДС",
    description:
      "Структура статей движения денежных средств для журнала операций и отчетов.",
    content: <DDSDirectory />,
  },
  {
    key: "directions",
    badge: "Направления",
    title: "Список направлений",
    description:
      "Направления бизнеса и денежного потока, которые используются в аналитике компании.",
    content: <DirectionList />,
  },
  {
    key: "contractors",
    badge: "Контрагенты",
    title: "Список контрагентов",
    description:
      "Единый справочник поставщиков, банков и других внешних участников операций.",
    content: <Contractors />,
  },
  {
    key: "tax",
    badge: "Налоги",
    title: "Налоговая ставка",
    description:
      "Ставки и параметры, используемые для корректного отражения налоговой нагрузки.",
    content: <TaxRate />,
  },
];

export default function Handbooks() {
  return (
    <div className="space-y-6">
      {handbookSections.map((section) => (
        <Card
          key={section.key}
          className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_18px_50px_-40px_rgba(15,23,42,0.24)]"
        >
          <div className="border-b border-slate-200 bg-[linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-5 py-5">
            <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
              {section.badge}
            </Badge>
            <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
              {section.title}
            </h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              {section.description}
            </p>
          </div>

          <div className="overflow-x-auto p-3.5 scrollbar-hide sm:p-4 min-[1366px]:p-5">
            {section.content}
          </div>
        </Card>
      ))}
    </div>
  );
}
