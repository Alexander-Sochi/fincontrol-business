import type { ActivityData } from "@/types/types";
import { formatCurrency } from "@/lib/utils";

const operationWord = (count: number) => {
  if (count % 100 >= 11 && count % 100 <= 14) return "операций";
  if (count % 10 === 1) return "операция";
  if (count % 10 >= 2 && count % 10 <= 4) return "операции";
  return "операций";
};

export default function DDSUnallocatedSummary({
  data,
  months,
}: {
  data?: ActivityData;
  months: string[];
}) {
  if (!data || months.length === 0) return null;

  const incomeAmount = months.reduce((sum, month) => sum + (data.income?.[month] ?? 0), 0);
  const expenseAmount = months.reduce(
    (sum, month) => sum + (data.consumption?.[month] ?? 0),
    0,
  );
  const hasCounts = Boolean(data.incomeCount || data.consumptionCount || data.unknownCount);
  const incomeCount = hasCounts
    ? months.reduce((sum, month) => sum + (data.incomeCount?.[month] ?? 0), 0)
    : null;
  const expenseCount = hasCounts
    ? months.reduce((sum, month) => sum + (data.consumptionCount?.[month] ?? 0), 0)
    : null;
  const unknownCount = months.reduce(
    (sum, month) => sum + (data.unknownCount?.[month] ?? 0),
    0,
  );
  const unknownAmount = months.reduce(
    (sum, month) => sum + (data.unknownAmount?.[month] ?? 0),
    0,
  );
  const totalCount =
    incomeCount === null || expenseCount === null
      ? null
      : incomeCount + expenseCount + unknownCount;

  if (
    (totalCount === null || totalCount === 0) &&
    unknownCount === 0 &&
    incomeAmount === 0 &&
    expenseAmount === 0 &&
    unknownAmount === 0
  ) {
    return null;
  }

  return (
    <section
      aria-label="Неразнесённые операции"
      className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
    >
      <strong>
        Неразнесено: {totalCount === null ? "—" : totalCount.toLocaleString("ru-RU")}{" "}
        {totalCount === null ? "операций" : operationWord(totalCount)}
      </strong>
      <span>
        Поступления: {incomeCount === null ? "—" : incomeCount.toLocaleString("ru-RU")} на {formatCurrency(incomeAmount)}
      </span>
      <span>
        Списания: {expenseCount === null ? "—" : expenseCount.toLocaleString("ru-RU")} на {formatCurrency(expenseAmount)}
      </span>
      {unknownCount > 0 ? (
        <span>
          Без направления: {unknownCount.toLocaleString("ru-RU")} на {formatCurrency(unknownAmount)}
        </span>
      ) : null}
    </section>
  );
}
