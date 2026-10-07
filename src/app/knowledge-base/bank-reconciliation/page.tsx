"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  Clock3,
  Landmark,
  LockKeyhole,
  RefreshCw,
  Search,
  SearchCheck,
  ShieldCheck,
  SlidersHorizontal,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReportHero, ReportPill } from "@/components/Reports/FintechReportChrome";
import { cn } from "@/lib/utils";
import {
  compareBankOperations,
  getReconciliationAccounts,
  getReconciliationBanks,
  type ReconciliationAccount,
  type ReconciliationAccountOption,
  type ReconciliationBank,
  type ReconciliationEntry,
  type ReconciliationResult,
  type ReconciliationRow,
} from "@/lib/bankReconciliation";

type View = "attention" | "all" | "matched";

const PAGE_SIZE = 20;
const issueStatuses = new Set(["different", "bank_only", "platform_only", "ambiguous", "probable_match"]);

const moneyFormatter = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const countFormatter = new Intl.NumberFormat("ru-RU");

const accountWord = (count: number) => {
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return "счетов";
  if (count % 10 === 1) return "счёт";
  if (count % 10 >= 2 && count % 10 <= 4) return "счёта";
  return "счетов";
};

const recordWord = (count: number) => {
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return "записей";
  if (count % 10 === 1) return "запись";
  if (count % 10 >= 2 && count % 10 <= 4) return "записи";
  return "записей";
};

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

const formatMoney = (value: number | null | undefined) =>
  value == null ? "—" : moneyFormatter.format(value) + " ₽";

const formatDate = (value: string | null | undefined) => {
  if (!value) return "Дата не указана";
  const [year, month, day] = value.split("-");
  return day && month && year ? day + "." + month + "." + year : value;
};

const dateInput = (value: Date) =>
  [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");

const previousMonth = () => {
  const today = new Date();
  return {
    from: dateInput(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
    to: dateInput(new Date(today.getFullYear(), today.getMonth(), 0)),
  };
};

const getPresets = () => {
  const today = new Date();
  return [
    {
      label: "Прошлый месяц",
      ...previousMonth(),
    },
    {
      label: "Этот месяц",
      from: dateInput(new Date(today.getFullYear(), today.getMonth(), 1)),
      to: dateInput(today),
    },
    {
      label: "Последние 7 дней",
      from: dateInput(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6)),
      to: dateInput(today),
    },
  ];
};

const statusMeta: Record<string, { label: string; badge: string; line: string }> = {
  matched: {
    label: "Совпадает",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    line: "border-l-emerald-400",
  },
  probable_match: {
    label: "Вероятное совпадение",
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    line: "border-l-amber-400",
  },
  different: {
    label: "Есть расхождение",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    line: "border-l-rose-400",
  },
  bank_only: {
    label: "Только в банке",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    line: "border-l-rose-400",
  },
  platform_only: {
    label: "Только в ФинТандеме",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    line: "border-l-rose-400",
  },
  ambiguous: {
    label: "Нужна проверка",
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    line: "border-l-amber-400",
  },
};

const differenceLabels: Record<string, string> = {
  amount: "сумма",
  direction: "направление",
  date: "дата",
};

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">{children}</span>;
}

function EntryDetails({
  entry,
  side,
}: {
  entry: ReconciliationEntry | null;
  side: "bank" | "platform";
}) {
  if (!entry) {
    return (
      <div className="flex min-h-24 items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-sm text-slate-400">
        <CircleHelp className="h-4 w-4 shrink-0" aria-hidden="true" />
        Нет операции
      </div>
    );
  }

  const income = entry.direction === "Income";
  const expense = entry.direction === "Expense";

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
            income ? "bg-emerald-50 text-emerald-600" : expense ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-600",
          )}
        >
          {income ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
        </span>
        <span className="text-base font-semibold tabular-nums tracking-tight text-slate-900">{formatMoney(entry.amount)}</span>
        <span className="text-xs text-slate-500">{income ? "Поступление" : expense ? "Списание" : "Направление не указано"}</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
        <span>{formatDate(entry.date)}</span>
        <span className="break-all">Счёт {entry.accountNumber}</span>
        {entry.documentNumber && <span>Документ № {entry.documentNumber}</span>}
      </div>
      {entry.description && <p className="line-clamp-2 break-words text-sm leading-5 text-slate-700" title={entry.description}>{entry.description}</p>}
      {entry.category && <p className="text-xs text-slate-500">Статья: {entry.category}</p>}
      {entry.sourceOperationId && (
        <p className="break-all text-[11px] text-slate-400" title={entry.sourceOperationId}>
          {side === "bank" ? "ID в банке: " : "ID источника: "}{entry.sourceOperationId}
        </p>
      )}
    </div>
  );
}

function OperationCard({ row }: { row: ReconciliationRow }) {
  const meta = statusMeta[row.status] ?? statusMeta.ambiguous;
  const differences = row.differences.map((item) => differenceLabels[item] ?? item).join(", ");

  return (
    <article className={cn("rounded-2xl border border-slate-200 border-l-4 bg-white p-4 shadow-[0_12px_34px_-30px_rgba(15,23,42,0.45)] sm:p-5", meta.line)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", meta.badge)}>
          {row.status === "matched" ? <Check className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
          {meta.label}
        </span>
        {differences && <span className="text-xs font-medium text-rose-700">Отличается: {differences}</span>}
        {row.matchMethod === "attributes" && !differences && <span className="text-xs text-amber-700">Сопоставлено по дате и сумме</span>}
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)] md:gap-5">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-blue-700">
            <Landmark className="h-3.5 w-3.5" /> Данные банка
          </div>
          <EntryDetails entry={row.bank} side="bank" />
        </div>
        <div className="hidden items-center justify-center text-slate-300 md:flex">
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 border-t border-slate-100 pt-3 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-slate-500">
            <Wallet className="h-3.5 w-3.5" /> ФинТандем
          </div>
          <EntryDetails entry={row.platform} side="platform" />
        </div>
      </div>
    </article>
  );
}

function AccountSummary({ account }: { account: ReconciliationAccount }) {
  const balance = (value: number | null) =>
    value == null ? "—" : moneyFormatter.format(value) + " " + (account.currency ?? "").trim();
  const comparison = [
    { label: "Поступления", bank: account.bankIncome, platform: account.platformIncome },
    { label: "Списания", bank: account.bankExpense, platform: account.platformExpense },
  ];

  return (
    <Card className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_20px_55px_-42px_rgba(15,23,42,0.5)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700"><Landmark className="h-5 w-5" /></span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Расчётный счёт</p>
            <h3 className="break-all text-sm font-semibold tracking-tight text-slate-900 sm:text-base">{account.accountNumber}</h3>
          </div>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">
          {account.currency ?? "Валюта не указана"}
        </span>
      </div>
      <div className="px-4 py-4 sm:px-5">
        <div className="mb-2 hidden grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))] gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400 sm:grid">
          <span>Движение</span><span>Банк</span><span>ФинТандем</span><span>Разница</span>
        </div>
        {comparison.map((item) => {
          const delta = item.platform - item.bank;
          return (
            <div key={item.label} className="border-t border-slate-100 py-3">
              <div className="sm:hidden">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-800">{item.label}</span>
                  <span className={cn("text-xs font-semibold tabular-nums", delta === 0 ? "text-emerald-700" : "text-rose-700")}>Разница {formatMoney(delta)}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div><p className="text-[11px] text-slate-500">Банк</p><p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{formatMoney(item.bank)}</p></div>
                  <div><p className="text-[11px] text-slate-500">ФинТандем</p><p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{formatMoney(item.platform)}</p></div>
                </div>
              </div>
              <div className="hidden grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))] gap-2 text-sm sm:grid">
                <span className="font-medium text-slate-700">{item.label}</span>
                <span className="min-w-0 break-words font-semibold tabular-nums text-slate-900">{formatMoney(item.bank)}</span>
                <span className="min-w-0 break-words font-semibold tabular-nums text-slate-900">{formatMoney(item.platform)}</span>
                <span className={cn("min-w-0 break-words font-semibold tabular-nums", delta === 0 ? "text-emerald-700" : "text-rose-700")}>{formatMoney(delta)}</span>
              </div>
            </div>
          );
        })}
        <p className="mt-1 text-[11px] text-slate-400">Разница = ФинТандем − банк. Операций: {countFormatter.format(account.bankOperations)} в банке, {countFormatter.format(account.platformOperations)} в ФинТандеме.</p>
      </div>
      <div className="grid gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs sm:grid-cols-2 sm:px-5">
        <div><span className="text-slate-500">Остаток банка на начало</span><span className="ml-2 font-semibold tabular-nums text-slate-800">{balance(account.bankOpeningBalance)}</span></div>
        <div><span className="text-slate-500">Остаток банка на конец</span><span className="ml-2 font-semibold tabular-nums text-slate-800">{balance(account.bankClosingBalance)}</span></div>
      </div>
    </Card>
  );
}

function WhyDifferences() {
  const reasons = [
    {
      title: "Платёж ещё проводится",
      text: "Банк включает в готовую выписку операции с окончательным статусом. Платёж в обработке может появиться позже.",
      icon: Clock3,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      title: "Загрузка не завершилась",
      text: "Если импорт банковских операций в ФинТандем ещё не выполнялся или завершился ошибкой, запись пока не появится в журнале.",
      icon: RefreshCw,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Реквизиты изменились",
      text: "Дата, сумма, направление или счёт в ФинТандеме могут отличаться от выписки. Ниже вы увидите конкретные операции для проверки.",
      icon: SlidersHorizontal,
      tone: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <Card className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_18px_55px_-42px_rgba(15,23,42,0.35)] sm:p-6">
      <SectionLabel>Помощь по сверке</SectionLabel>
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
        Почему данные банка и ФинТандема могут отличаться?
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
        Несовпадение не всегда означает потерянный платёж. Сначала проверьте, на каком этапе появилась разница.
      </p>
      <div className="mt-5 grid gap-3 lg:grid-cols-3">
        {reasons.map((reason) => (
          <div key={reason.title} className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", reason.tone)}>
              <reason.icon className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{reason.title}</h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">{reason.text}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function BankReconciliationPage() {
  const [dates] = useState(previousMonth);
  const [from, setFrom] = useState(dates.from);
  const [to, setTo] = useState(dates.to);
  const [banks, setBanks] = useState<ReconciliationBank[]>([]);
  const [bankCode, setBankCode] = useState("");
  const [accounts, setAccounts] = useState<ReconciliationAccountOption[]>([]);
  const [accountSelection, setAccountSelection] = useState("");
  const [manualAccount, setManualAccount] = useState("");
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [accountsError, setAccountsError] = useState(false);
  const [result, setResult] = useState<ReconciliationResult | null>(null);
  const [loadingBanks, setLoadingBanks] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("attention");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    let cancelled = false;
    getReconciliationBanks()
      .then((available) => {
        if (cancelled) return;
        setBanks(available);
        setBankCode(available.find((bank) => bank.connected && bank.supported)?.code ?? "");
      })
      .catch((caught) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Не удалось проверить подключения банков.");
      })
      .finally(() => { if (!cancelled) setLoadingBanks(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!bankCode) {
      setAccounts([]);
      setLoadingAccounts(false);
      setAccountsError(false);
      return;
    }

    let cancelled = false;
    setAccounts([]);
    setLoadingAccounts(true);
    setAccountsError(false);
    getReconciliationAccounts(bankCode)
      .then((available) => {
        if (!cancelled) setAccounts(available);
      })
      .catch(() => {
        if (!cancelled) setAccountsError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingAccounts(false);
      });
    return () => { cancelled = true; };
  }, [bankCode]);

  const selectedBank = banks.find((bank) => bank.code === bankCode);
  const accountNumber = accountSelection === "manual" ? manualAccount : accountSelection;
  const presets = getPresets();
  const attentionCount = result
    ? result.summary.different + result.summary.bankOnly + result.summary.platformOnly + result.summary.ambiguous + result.summary.probableMatches
    : 0;

  const rows = useMemo(() => {
    if (!result) return [];
    const query = search.trim().toLocaleLowerCase("ru-RU");
    return result.rows.filter((row) => {
      if (view === "attention" && !issueStatuses.has(row.status)) return false;
      if (view === "matched" && row.status !== "matched") return false;
      if (!query) return true;
      const values = [row.bank, row.platform].flatMap((entry) => entry
        ? [entry.accountNumber, entry.date, entry.amount, entry.description, entry.documentNumber, entry.sourceOperationId, entry.category]
        : []);
      return values.some((value) => String(value ?? "").toLocaleLowerCase("ru-RU").includes(query));
    });
  }, [result, view, search]);

  const updateFilter = (nextView: View) => {
    setView(nextView);
    setVisibleCount(PAGE_SIZE);
  };
  const updateSearch = (value: string) => {
    setSearch(value);
    setVisibleCount(PAGE_SIZE);
  };
  const clearResult = () => {
    setResult(null);
    setError(null);
    setSearch("");
  };

  const runComparison = async () => {
    setError(null);
    setResult(null);
    if (!bankCode) { setError("Выберите подключённый банк."); return; }
    if (!from || !to || to < from || to > dateInput(new Date())) {
      setError("Укажите корректный период сверки.");
      return;
    }
    const days = Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000) + 1;
    if (days > 93) { setError("За один раз можно проверить не более 93 дней."); return; }
    if ((accountSelection === "manual" || accountNumber) && !/^\d{20}$/.test(accountNumber)) {
      setError("Номер счёта должен содержать 20 цифр.");
      return;
    }

    setLoading(true);
    try {
      const data = await compareBankOperations({ bankCode, from, to, accountNumber: accountNumber || undefined });
      setResult(data);
      setView("attention");
      setSearch("");
      setVisibleCount(PAGE_SIZE);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Не удалось выполнить сверку.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      <ReportHero
        eyebrow="Контроль банковских операций"
        title="Сверка с банком"
        description="Проверьте, что операции в ФинТандеме совпадают со свежей выпиской из банка. Расхождения видны по каждому счёту и платежу."
        pills={
          <>
            <ReportPill icon={<ArrowRightLeft className="h-4 w-4" />} label="Банк ↔ ФинТандем" accent="blue" />
            <ReportPill icon={<LockKeyhole className="h-4 w-4" />} label="Только просмотр" />
          </>
        }
      />

      <WhyDifferences />

      <Card className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_24px_65px_-43px_rgba(15,23,42,0.45)]">
        <div className="h-1 bg-gradient-to-r from-blue-700 via-sky-500 to-cyan-300" aria-hidden="true" />
        <div className="grid xl:grid-cols-[minmax(0,1fr)_270px]">
          <div className="p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <SectionLabel>Параметры</SectionLabel>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">Настройте сверку</h2>
                <p className="mt-1 text-sm text-slate-500">Выберите банк, счёт и период. Выписку получим из банка при проверке.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Данные не изменяются
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
                <span>Банк</span>
                <span className="relative block">
                  <Landmark className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-blue-600" aria-hidden="true" />
                  <select
                    aria-label="Банк"
                    value={bankCode}
                    onChange={(event) => {
                      setBankCode(event.target.value);
                      setAccountSelection("");
                      setManualAccount("");
                      clearResult();
                    }}
                    disabled={loadingBanks || loading}
                    className={cn(inputClass, "appearance-none pl-10 pr-10")}
                  >
                    <option value="">{loadingBanks ? "Проверяем подключения…" : "Выберите подключённый банк"}</option>
                    {banks.map((bank) => (
                      <option key={bank.code} value={bank.code} disabled={!bank.connected || !bank.supported}>
                        {bank.name}{!bank.connected ? " · не подключён" : !bank.supported ? " · сверка скоро" : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
                </span>
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
                <span>Банковский счёт</span>
                <span className="relative block">
                  <Wallet className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-blue-600" aria-hidden="true" />
                  <select
                    aria-label="Банковский счёт"
                    value={accountSelection}
                    onChange={(event) => { setAccountSelection(event.target.value); setManualAccount(""); clearResult(); }}
                    disabled={!bankCode || loading}
                    className={cn(inputClass, "appearance-none pl-10 pr-10")}
                  >
                    <option value="">Все доступные счета</option>
                    {accounts.map((account) => (
                      <option key={account.accountNumber} value={account.accountNumber}>
                        {account.accountNumber}{account.currency ? " · " + account.currency : ""}{account.name ? " · " + account.name : ""}
                      </option>
                    ))}
                    <option value="manual">Указать номер вручную</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
                </span>
                {loadingAccounts && <span role="status" className="block text-xs font-normal text-slate-500">Получаем список счетов из банка…</span>}
                {accountsError && <span className="block text-xs font-normal text-amber-700">Список счетов не загрузился. Можно проверить все счета или указать номер вручную.</span>}
              </label>
              {accountSelection === "manual" && (
                <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
                  <span>Номер счёта</span>
                  <input
                    aria-label="Номер счёта"
                    inputMode="numeric"
                    maxLength={20}
                    placeholder="20 цифр расчётного счёта"
                    value={manualAccount}
                    onChange={(event) => { setManualAccount(event.target.value.replace(/\D/g, "")); clearResult(); }}
                    disabled={loading}
                    className={inputClass}
                  />
                </label>
              )}
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>С даты</span>
                <input aria-label="С даты" type="date" value={from} onChange={(event) => { setFrom(event.target.value); clearResult(); }} disabled={loading} className={inputClass} />
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>По дату</span>
                <input aria-label="По дату" type="date" value={to} onChange={(event) => { setTo(event.target.value); clearResult(); }} disabled={loading} className={inputClass} />
              </label>
              <div className="flex flex-wrap gap-2 sm:col-span-2" aria-label="Быстрый выбор периода">
                {presets.map((preset) => {
                  const active = from === preset.from && to === preset.to;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => { setFrom(preset.from); setTo(preset.to); clearResult(); }}
                      disabled={loading}
                      aria-pressed={active}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100",
                        active ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              <Button
                type="button"
                onClick={runComparison}
                disabled={loading || loadingBanks || !bankCode}
                className="h-11 rounded-xl bg-blue-700 px-5 text-sm font-semibold shadow-[0_12px_24px_-12px_rgba(29,78,216,0.8)] hover:bg-blue-800"
              >
                {loading ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <SearchCheck className="mr-2 h-4 w-4" />}
                {loading ? "Получаем выписку…" : "Проверить"}
              </Button>
              <span className="text-xs leading-5 text-slate-500">Сверка доступна за период до 93 дней.</span>
            </div>
            {error && (
              <div role="alert" className="mt-4 flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </div>
            )}
            {!loadingBanks && !banks.some((bank) => bank.connected && bank.supported) && !error && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                Нет подключённого банка с доступной сверкой. Проверьте подключение Точки в настройках интеграций.
              </div>
            )}
          </div>

          <aside className="flex flex-col justify-between border-t border-slate-200 bg-gradient-to-b from-slate-50 to-blue-50/70 p-5 xl:border-l xl:border-t-0 xl:p-6">
            <div>
              <SectionLabel>Источник данных</SectionLabel>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white bg-white/90 p-3 shadow-sm">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white"><Landmark className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{selectedBank?.name ?? "Банк не выбран"}</p>
                  <p className={cn("mt-0.5 flex items-center gap-1.5 text-xs", selectedBank?.connected ? "text-emerald-700" : "text-slate-500")}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", selectedBank?.connected ? "bg-emerald-500" : "bg-slate-300")} />
                    {loadingBanks ? "Проверяем подключение" : selectedBank?.connected ? "Подключён" : "Ожидает подключения"}
                  </p>
                </div>
              </div>
              <div className="mt-5 space-y-4 text-sm text-slate-600">
                <div className="flex gap-2.5"><RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" /><span>Новая выписка запрашивается при каждой проверке.</span></div>
                <div className="flex gap-2.5"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" /><span>Операции в ФинТандеме остаются без изменений.</span></div>
              </div>
            </div>
            <div className="mt-6 flex items-start gap-2 border-t border-blue-100 pt-4 text-xs leading-5 text-slate-500">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
              Банк может готовить выписку несколько минут.
            </div>
          </aside>
        </div>
      </Card>

      {loading && (
        <div role="status" className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm text-blue-900">
          <RefreshCw className="h-5 w-5 shrink-0 animate-spin" />
          <div><p className="font-semibold">Получаем данные из банка</p><p className="mt-0.5 text-blue-700">После подготовки выписки сравним её с журналом ФинТандема.</p></div>
        </div>
      )}

      {result && (
        <div className="space-y-5" aria-live="polite">
          <div className={cn(
            "flex flex-wrap items-center justify-between gap-4 rounded-[22px] border px-5 py-5 shadow-sm sm:px-6",
            attentionCount ? "border-amber-200 bg-gradient-to-r from-amber-50 to-white" : "border-emerald-200 bg-gradient-to-r from-emerald-50 to-white",
          )}>
            <div className="flex items-start gap-3">
              <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", attentionCount ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700")}>
                {attentionCount ? <TriangleAlert className="h-5 w-5" /> : <CheckCheck className="h-5 w-5" />}
              </span>
              <div>
                <SectionLabel>Результат сверки</SectionLabel>
                <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-slate-950">
                  {attentionCount ? "Есть операции для проверки" : "Операции сопоставлены"}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {attentionCount ? "Для проверки: " + countFormatter.format(attentionCount) + " " + recordWord(attentionCount) + "." : "Записей, требующих внимания, не найдено."} Период: {formatDate(result.from)} — {formatDate(result.to)}.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-600">
              <Clock3 className="h-3.5 w-3.5 text-blue-600" />
              Выписка получена {new Date(result.fetchedAtUtc).toLocaleString("ru-RU")}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "В выписке банка", value: result.summary.bankOperations, detail: "Операций за период", icon: Landmark, tone: "blue" },
              { label: "В ФинТандеме", value: result.summary.platformOperations, detail: "Операций по этим счетам", icon: Wallet, tone: "slate" },
              { label: "Точно совпали", value: result.summary.matched, detail: "По ID банковской операции", icon: CheckCheck, tone: "emerald" },
              { label: "Требуют внимания", value: attentionCount, detail: "Включая вероятные совпадения", icon: TriangleAlert, tone: attentionCount ? "amber" : "emerald" },
            ].map((metric) => (
              <Card key={metric.label} className="rounded-[20px] border border-slate-200 bg-white p-4 shadow-[0_15px_38px_-32px_rgba(15,23,42,0.45)]">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-xs font-medium text-slate-500">{metric.label}</p><p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-slate-950">{countFormatter.format(metric.value)}</p></div>
                  <span className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    metric.tone === "blue" ? "bg-blue-50 text-blue-700" : metric.tone === "emerald" ? "bg-emerald-50 text-emerald-700" : metric.tone === "amber" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700",
                  )}><metric.icon className="h-5 w-5" /></span>
                </div>
                <p className="mt-2 text-xs text-slate-500">{metric.detail}</p>
              </Card>
            ))}
          </div>

          {result.summary.pendingExcluded > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
              <CircleHelp className="h-4 w-4 shrink-0" />
              Операций без окончательного статуса не включено в сверку: {countFormatter.format(result.summary.pendingExcluded)}.
            </div>
          )}

          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div><SectionLabel>Итоги по счетам</SectionLabel><h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">Где возникла разница</h2></div>
              <span className="text-xs text-slate-500">{countFormatter.format(result.accounts.length)} {accountWord(result.accounts.length)}</span>
            </div>
            <div className="grid gap-3 xl:grid-cols-2">
              {result.accounts.map((account) => <AccountSummary key={account.accountNumber} account={account} />)}
            </div>
          </section>

          <section className="space-y-3">
            <div><SectionLabel>Детальная проверка</SectionLabel><h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">Сопоставление операций</h2></div>
            <Card className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Показать операции">
                  {([
                    ["attention", "Требуют внимания", attentionCount],
                    ["all", "Все операции", result.rows.length],
                    ["matched", "Совпадают", result.summary.matched],
                  ] as const).map(([option, label, count]) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => updateFilter(option)}
                      aria-pressed={view === option}
                      className={cn(
                        "rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm",
                        view === option ? "bg-blue-700 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                      )}
                    >
                      {label} <span className={cn("ml-1 tabular-nums", view === option ? "text-blue-100" : "text-slate-400")}>{countFormatter.format(count)}</span>
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    aria-label="Поиск операций"
                    value={search}
                    onChange={(event) => updateSearch(event.target.value)}
                    placeholder="Сумма, ID, описание, счёт"
                    className={cn(inputClass, "h-9 pl-9 text-xs")}
                  />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Показано {countFormatter.format(Math.min(rows.length, visibleCount))} из {countFormatter.format(rows.length)}
                <span className="mx-1 text-slate-300">·</span>
                Вероятные совпадения требуют ручной проверки
              </div>
            </Card>

            {rows.length ? (
              <>
                <div className="space-y-3">
                  {rows.slice(0, visibleCount).map((row, index) => (
                    <OperationCard key={String(row.bank?.id ?? "bank") + "-" + String(row.platform?.id ?? "platform") + "-" + index} row={row} />
                  ))}
                </div>
                {visibleCount < rows.length && (
                  <div className="flex justify-center">
                    <Button type="button" variant="outline" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)} className="rounded-xl border-slate-200 bg-white px-5">
                      Показать ещё {countFormatter.format(Math.min(PAGE_SIZE, rows.length - visibleCount))}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <Card className="rounded-[22px] border border-slate-200 bg-white px-5 py-10 text-center shadow-sm">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  {search ? <Search className="h-5 w-5" /> : <CheckCheck className="h-5 w-5" />}
                </span>
                <h3 className="mt-3 font-semibold text-slate-900">{search ? "По вашему запросу ничего не найдено" : view === "attention" ? "Операций для проверки нет" : "Операций в этом разделе нет"}</h3>
                <p className="mt-1 text-sm text-slate-500">{search ? "Измените запрос или фильтр." : "Вы можете посмотреть все операции по выбранному периоду."}</p>
              </Card>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
