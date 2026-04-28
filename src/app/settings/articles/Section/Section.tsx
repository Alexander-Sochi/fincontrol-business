import Handbooks from "./Handbooks/Handbook";
import AccountBalances from "./AccountsInformation/AccountsInformation";
import Contractors from "./Contractors/Contractors";
import DDSDirectory from "./DDSDirectory/DDSDirectory";
import DirectionList from "./DirectionList/DirectionList";
import TaxRate from "./TaxRate/TaxRate";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { type ArticlesButton, ButtonsValues } from "../data/buttons";

const sectionDescriptions: Record<ButtonsValues, string> = {
  [ButtonsValues.handbooks]:
    "Все ключевые справочники компании собраны в одном месте для быстрой настройки финансовой модели.",
  [ButtonsValues.initialAccountBalances]:
    "Настраивайте информацию по счетам и поддерживайте корректную базу для операций и отчетов.",
  [ButtonsValues.cashFlowCategories]:
    "Управляйте деревом статей ДДС, чтобы операции и отчеты собирались по правильной структуре.",
  [ButtonsValues.directionsList]:
    "Поддерживайте список направлений, который используется в операционном и управленческом учете.",
  [ButtonsValues.contractorList]:
    "Редактируйте справочник контрагентов для единообразной работы с операциями и импортом.",
  [ButtonsValues.autoSettings]:
    "Настраивайте ставки и параметры, которые используются в налоговом контуре системы.",
  [ButtonsValues.profitLossCategories]:
    "Категории прибыли и убытков доступны в общем контуре справочников.",
};

export default function Section({
  activeButton,
}: {
  activeButton: ArticlesButton;
}) {
  const content = (() => {
    if (activeButton.id === 1) {
      return <Handbooks />;
    }

    if (activeButton.id === 2) {
      return <AccountBalances />;
    }

    if (activeButton.id === 3) {
      return <DDSDirectory />;
    }

    if (activeButton.id === 4) {
      return <DirectionList />;
    }

    if (activeButton.id === 5) {
      return <Contractors />;
    }

    if (activeButton.id === 6) {
      return <TaxRate />;
    }

    return null;
  })();

  return (
    <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
      <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.1),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-6 py-6">
        <Badge className="rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-emerald-700">
          Активный раздел
        </Badge>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
          {activeButton.buttonName}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {sectionDescriptions[activeButton.value]}
        </p>
      </div>

      <div className="bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(241,245,249,0.66))] p-3.5 sm:p-5 min-[1366px]:p-6">
        {activeButton.id === 1 ? (
          content
        ) : (
          <div className="overflow-x-auto rounded-[28px] border border-slate-200 bg-white p-3.5 shadow-[0_18px_50px_-40px_rgba(15,23,42,0.24)] scrollbar-hide sm:p-4 min-[1366px]:p-5">
            {content}
          </div>
        )}
      </div>
    </Card>
  );
}
