import { ChevronDown, TriangleAlert } from "lucide-react";

export default function DDSBalanceNotice({
  accounts,
}: {
  accounts: Array<{ accountName: string; balanceStatus?: string }>;
}) {
  const unverified = accounts.filter(
    (account) => account.balanceStatus === "unverified",
  );
  if (unverified.length === 0) return null;

  return (
    <section
      role="note"
      className="border-b border-amber-200 bg-amber-50/70 px-3 py-2.5 md:px-4"
    >
      <details className="group rounded-xl border border-amber-200 bg-white/90 shadow-sm">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 rounded-xl px-3 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-amber-500 [&::-webkit-details-marker]:hidden">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <TriangleAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-amber-950">
              Остатки требуют сверки с банком
            </span>
            <span className="mt-0.5 block text-[11px] leading-4 text-slate-600">
              Суммы на начало и конец периода рассчитаны по сохранённым
              остаткам.
            </span>
          </span>
          <span className="ml-11 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900 sm:ml-0">
            <span className="group-open:hidden">
              Показать счета: {unverified.length}
            </span>
            <span className="hidden group-open:inline">Скрыть счета</span>
            <ChevronDown
              className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </span>
        </summary>
        <div className="border-t border-amber-100 px-3 pb-3 pt-2.5">
          <p className="mb-2 text-[11px] text-slate-600">Счета для сверки:</p>
          <ul
            tabIndex={0}
            className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:grid-cols-2 xl:grid-cols-3"
          >
            {unverified.map((account, index) => (
              <li
                key={`${account.accountName}-${index}`}
                className="rounded-md border border-amber-100 bg-amber-50/60 px-2.5 py-1.5 text-[11px] leading-4 text-slate-700 [overflow-wrap:anywhere]"
              >
                {account.accountName}
              </li>
            ))}
          </ul>
        </div>
      </details>
    </section>
  );
}
