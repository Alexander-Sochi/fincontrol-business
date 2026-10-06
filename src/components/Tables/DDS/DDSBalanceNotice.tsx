export default function DDSBalanceNotice({
  accounts,
}: {
  accounts: Array<{ accountName: string; balanceStatus?: string }>;
}) {
  const unverified = accounts.filter((account) => account.balanceStatus === "unverified");
  if (unverified.length === 0) return null;

  return (
    <p
      role="note"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs leading-5 text-amber-950"
    >
      Остатки требуют сверки с банком: {unverified.map((account) => account.accountName).join(", ")}.
      Начальные и конечные суммы рассчитаны от сохранённых исходных остатков.
    </p>
  );
}
