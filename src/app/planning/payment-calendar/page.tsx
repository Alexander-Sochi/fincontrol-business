"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Dialog, Transition } from "@headlessui/react";
import { DateTime } from "luxon";
import {
  Payment,
  ContractorData,
  AccountInformationsData,
} from "@/types/types";
import { generateCalendar, CalendarDay } from "@/lib/calendar";
import { getPaymentsByDate } from "@/lib/payments";
import {
  getPayments,
  createPayment,
  updatePayment,
  deletePayments,
} from "@/lib/payment-calendar";
import { fetchContractorsData } from "@/lib/contractors";
import { fetchAccountsInformationData } from "@/lib/balances";

const WEEK_DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] as const;

type DrawerMode = "list" | "form";

export default function PaymentCalendarPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  const [editing, setEditing] = useState<Payment | null>(null);
  const [contractors, setContractors] = useState<ContractorData[]>([]);
  const [accounts, setAccounts] = useState<AccountInformationsData[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>("list");
  const [selectedDate, setSelectedDate] = useState<string | undefined>(
    undefined,
  );

  const [form, setForm] = useState<Partial<Payment & { date: string | null }>>({
    type: "Expense",
  });

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const calendar: CalendarDay[] = useMemo(
    () => generateCalendar(currentDate.getFullYear(), currentDate.getMonth()),
    [currentDate],
  );

  const loadInitialData = useCallback(async () => {
    const [paymentsResult, contractorsResult, accountsResult] =
      await Promise.allSettled([
        getPayments(),
        fetchContractorsData({ silent: true }),
        fetchAccountsInformationData({ silent: true }),
      ]);

    const failedSections: string[] = [];

    if (paymentsResult.status === "fulfilled") {
      setPayments(paymentsResult.value ?? []);
    } else {
      setPayments([]);
      failedSections.push("платежи");
    }

    if (
      contractorsResult.status === "fulfilled" &&
      contractorsResult.value !== null
    ) {
      setContractors(contractorsResult.value);
    } else {
      setContractors([]);
      failedSections.push("контрагенты");
    }

    if (accountsResult.status === "fulfilled") {
      setAccounts(accountsResult.value ?? []);
    } else {
      setAccounts([]);
      failedSections.push("счета");
    }

    setLoadError(
      failedSections.length
        ? `Не удалось загрузить: ${failedSections.join(", ")}. Можно продолжить работу с доступными данными.`
        : null,
    );
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadInitialData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadInitialData]);

  async function loadPayments() {
    try {
      const data = await getPayments();
      setPayments(data ?? []);
      setLoadError(null);
    } catch {
      setLoadError("Не удалось обновить список платежей. Попробуйте ещё раз.");
    }
  }

  const contractorMap = useMemo(
    () =>
      Object.fromEntries(
        contractors.map((contractor) => [
          String(contractor.id),
          contractor.name,
        ]),
      ),
    [contractors],
  );

  const accountMap = useMemo(
    () =>
      Object.fromEntries(
        accounts.map((account) => [String(account.id), account.name]),
      ),
    [accounts],
  );

  const selectedDayPayments = useMemo(() => {
    if (!selectedDate) return [];

    return [
      ...getPaymentsByDate(payments, DateTime.fromISO(selectedDate).toJSDate()),
    ].sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0));
  }, [payments, selectedDate]);

  const selectedDayTotals = useMemo(() => {
    const income = selectedDayPayments
      .filter((payment) => payment.type === "Income")
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    const expense = selectedDayPayments
      .filter((payment) => payment.type === "Expense")
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    return {
      income,
      expense,
      net: income - expense,
      count: selectedDayPayments.length,
    };
  }, [selectedDayPayments]);

  const currentMonthPayments = useMemo(() => {
    return payments.filter((payment) => {
      const rawDate = payment.paymentDate || payment.date;
      if (!rawDate) return false;

      const dt = DateTime.fromISO(rawDate);
      if (!dt.isValid) return false;

      return (
        dt.year === currentDate.getFullYear() &&
        dt.month === currentDate.getMonth() + 1
      );
    });
  }, [payments, currentDate]);

  const monthStats = useMemo(() => {
    const income = currentMonthPayments
      .filter((payment) => payment.type === "Income")
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    const expense = currentMonthPayments
      .filter((payment) => payment.type === "Expense")
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    const activeDays = new Set(
      currentMonthPayments.map(
        (payment) => payment.paymentDate || payment.date,
      ),
    ).size;

    return {
      income,
      expense,
      net: income - expense,
      operations: currentMonthPayments.length,
      activeDays,
    };
  }, [currentMonthPayments]);

  const monthLabel = useMemo(() => {
    const label = currentDate.toLocaleDateString("ru-RU", {
      month: "long",
      year: "numeric",
    });

    return capitalize(label);
  }, [currentDate]);

  const selectedDateLabel = useMemo(() => {
    if (!selectedDate) return "";

    return capitalize(
      DateTime.fromISO(selectedDate).setLocale("ru").toFormat("d LLLL yyyy"),
    );
  }, [selectedDate]);

  const isFormInvalid =
    !form.title ||
    !form.date ||
    !form.amount ||
    Number(form.amount) <= 0 ||
    !form.type;

  function handleDayClick(day: CalendarDay) {
    const iso =
      DateTime.fromJSDate(day.date).startOf("day").toISODate() ?? undefined;
    if (!iso) return;

    if (!day.currentMonth) {
      setCurrentDate(new Date(day.date));
    }

    setSelectedDate(iso);
    setEditing(null);
    setDrawerMode("list");
    setForm({ date: iso, type: "Expense" });
    setIsDrawerOpen(true);
  }

  function openCreateOnDay(dateISO: string) {
    setEditing(null);
    setSelectedDate(dateISO);
    setDrawerMode("form");
    setForm({
      date: dateISO,
      type: "Expense",
      title: "",
      amount: undefined,
      account: "",
      contractors: "",
    });
    setIsDrawerOpen(true);
  }

  function openEdit(payment: Payment) {
    const dateISO = payment.paymentDate || payment.date;

    setEditing(payment);
    setSelectedDate(dateISO);
    setDrawerMode("form");
    setForm({
      ...payment,
      date: dateISO,
      amount: Number(payment.amount || 0),
    });
    setIsDrawerOpen(true);
  }

  function safeCloseDrawer() {
    setIsDrawerOpen(false);
    setEditing(null);
    setDrawerMode("list");
  }

  async function handleCreate() {
    if (isFormInvalid) return;

    const dateISO = String(form.date);

    const payment: Payment = {
      id: crypto.randomUUID(),
      title: String(form.title),
      amount: Number(form.amount),
      type: form.type as "Income" | "Expense",
      date: dateISO,
      paymentDate: dateISO,
      contractors: String(form.contractors || ""),
      account: String(form.account || ""),
      createdAt: new Date().toISOString(),
      isDeleted: false,
    };

    try {
      await createPayment([payment]);
      await loadPayments();

      setSelectedDate(dateISO);
      setDrawerMode("list");
      setEditing(null);
      setForm({ date: dateISO, type: "Expense" });
    } catch {
      setLoadError("Не удалось создать платёж. Проверьте данные и повторите.");
    }
  }

  async function handleUpdate() {
    if (!editing || isFormInvalid) return;

    const updated: Payment = {
      ...editing,
      title: String(form.title),
      amount: Number(form.amount),
      type: form.type as "Income" | "Expense",
      date: String(form.date),
      paymentDate: String(form.date),
      contractors: String(form.contractors || ""),
      account: String(form.account || ""),
    };

    try {
      await updatePayment(updated); // Обновление на сервере
      await loadPayments(); // Загрузка актуальных данных

      setSelectedDate(String(form.date)); // Обновляем выбранную дату
      setDrawerMode("list"); // Переводим в режим списка
      setEditing(null); // Очищаем состояние редактирования
      setForm({ date: String(form.date), type: "Expense" }); // Сбрасываем форму
    } catch {
      setLoadError("Не удалось сохранить изменения платежа. Попробуйте ещё раз.");
    }
  }

  async function handleDelete(id: string) {
    try {
      await deletePayments([id]);
      await loadPayments();
      setDrawerMode("list");
      setEditing(null);
    } catch {
      setLoadError("Не удалось удалить платёж. Попробуйте ещё раз.");
    }
  }

  function changeMonth(step: number) {
    const next = new Date(currentDate);
    next.setMonth(next.getMonth() + step);
    setCurrentDate(next);
  }

  function goToToday() {
    setCurrentDate(new Date());
  }

  function getContractorName(value?: string) {
    if (!value) return "Не указан";
    return contractorMap[String(value)] || value;
  }

  function getAccountName(value?: string) {
    if (!value) return "Не указан";
    return accountMap[String(value)] || value;
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <div className="mx-auto w-full max-w-[1640px] p-3 sm:p-4 min-[1366px]:p-5 min-[1920px]:max-w-[1740px] min-[1920px]:p-6">
        {/* HERO / TOP SUMMARY */}
        <section className="mb-6 overflow-hidden rounded-[30px] border border-slate-200/70 bg-white shadow-[0_20px_70px_-30px_rgba(15,23,42,0.35)]">
          <div className="app-hero-surface relative overflow-hidden px-4 py-5 sm:px-6 sm:py-6 min-[1366px]:px-7 min-[1366px]:py-7">
            <div className="relative flex flex-col gap-5 min-[1366px]:flex-row min-[1366px]:items-end min-[1366px]:justify-between">
              <div className="max-w-2xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-900/10 px-3 py-1.5 text-xs font-medium text-white/95 backdrop-blur">
                  <CalendarIcon className="h-4 w-4" />
                  Платёжный календарь
                </div>

                <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl min-[1366px]:text-[2.45rem]">
                  Современное управление денежным потоком
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100/90 md:text-base">
                  Контролируйте плановые поступления и списания в едином
                  календаре.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={goToToday}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-900/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur transition hover:bg-slate-900/15"
                >
                  <DotIcon className="h-4 w-4 text-emerald-300" />
                  Сегодня
                </button>

                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-900/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur">
                  <WalletIcon className="h-4 w-4 text-blue-200" />
                  {monthLabel}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-2 min-[1366px]:grid-cols-4 min-[1366px]:p-5">
            <StatCard
              label="Поступления месяца"
              value={formatCurrency(monthStats.income)}
              tone="emerald"
              icon={<ArrowUpIcon className="h-5 w-5" />}
            />

            <StatCard
              label="Списания месяца"
              value={formatCurrency(monthStats.expense)}
              tone="rose"
              icon={<ArrowDownIcon className="h-5 w-5" />}
            />

            <StatCard
              label="Чистый поток"
              value={formatCurrency(monthStats.net)}
              tone={monthStats.net >= 0 ? "blue" : "rose"}
              icon={<WalletIcon className="h-5 w-5" />}
            />

            <StatCard
              label="Операций / активных дней"
              value={`${monthStats.operations} / ${monthStats.activeDays}`}
              tone="slate"
              icon={<CalendarIcon className="h-5 w-5" />}
            />
          </div>
        </section>

        {loadError ? (
          <div className="mb-4 rounded-[20px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900 shadow-[0_18px_40px_-34px_rgba(180,83,9,0.35)]">
            {loadError}
          </div>
        ) : null}

        {/* CALENDAR */}
        <section className="overflow-hidden rounded-[30px] border border-slate-200/70 bg-white shadow-[0_20px_70px_-30px_rgba(15,23,42,0.22)]">
          <div className="border-b border-slate-200/80 px-4 py-4 md:px-6 md:py-5">
            <div className="flex flex-col gap-4 min-[1366px]:flex-row min-[1366px]:items-center min-[1366px]:justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">
                  Финансовый календарь
                </div>
                <h2 className="mt-1 text-xl font-semibold text-slate-900 md:text-2xl">
                  {monthLabel}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                >
                  <ChevronLeftIcon className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={goToToday}
                  className="inline-flex items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                >
                  Текущий месяц
                </button>

                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                >
                  <ChevronRightIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto p-3 sm:p-4 min-[1366px]:p-5">
            <div className="min-w-[860px] min-[1200px]:min-w-[920px]">
              <div className="mb-3 grid grid-cols-7 gap-2.5 min-[1366px]:gap-3">
                {WEEK_DAYS.map((day) => (
                  <div
                    key={day}
                    className="px-2 pb-1 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2.5 min-[1366px]:gap-3">
                {calendar.map((day, index) => {
                  const dayISO =
                    DateTime.fromJSDate(day.date).toISODate() ?? "";
                  const dayPayments = getPaymentsByDate(payments, day.date);

                  const dayIncome = dayPayments
                    .filter((payment) => payment.type === "Income")
                    .reduce(
                      (sum, payment) => sum + Number(payment.amount || 0),
                      0,
                    );

                  const dayExpense = dayPayments
                    .filter((payment) => payment.type === "Expense")
                    .reduce(
                      (sum, payment) => sum + Number(payment.amount || 0),
                      0,
                    );

                  const isToday = DateTime.fromJSDate(day.date).hasSame(
                    DateTime.local(),
                    "day",
                  );

                  const isSelected = selectedDate === dayISO;
                  const visiblePayments = dayPayments.slice(0, 3);
                  const hiddenCount =
                    dayPayments.length - visiblePayments.length;

                  return (
                    <div
                      key={`${dayISO}-${index}`}
                      onClick={() => handleDayClick(day)}
                      className={[
                        "group relative min-h-[148px] cursor-pointer overflow-hidden rounded-[22px] border p-3 transition-all duration-200 min-[1366px]:min-h-[164px] min-[1366px]:rounded-[24px] min-[1366px]:p-4",
                        day.currentMonth
                          ? "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_18px_30px_-20px_rgba(37,99,235,0.38)]"
                          : "border-slate-100 bg-slate-50/80 text-slate-300",
                        isSelected ? "ring-2 ring-blue-500/70" : "",
                      ].join(" ")}
                    >
                      <div
                        className={[
                          "absolute inset-x-0 top-0 h-1",
                          isToday
                            ? "bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-600"
                            : "bg-transparent",
                        ].join(" ")}
                      />

                      <div className="mb-3 flex items-start justify-between gap-3 min-[1366px]:mb-4">
                        <div
                          className={[
                            "inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-sm font-semibold",
                            isToday
                              ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                              : day.currentMonth
                                ? "bg-slate-100 text-slate-700"
                                : "bg-slate-100 text-slate-400",
                          ].join(" ")}
                        >
                          {day.date.getDate()}
                        </div>

                        {day.currentMonth && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openCreateOnDay(dayISO);
                            }}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 opacity-0 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 group-hover:opacity-100"
                          >
                            <PlusIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {dayPayments.length > 0 ? (
                        <>
                          <div className="mb-3 flex flex-wrap gap-2">
                            {dayIncome > 0 && (
                              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                                + {formatCompactCurrency(dayIncome)}
                              </span>
                            )}

                            {dayExpense > 0 && (
                              <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-100">
                                - {formatCompactCurrency(dayExpense)}
                              </span>
                            )}
                          </div>

                          <div className="space-y-2">
                            {visiblePayments.map((payment) => (
                              <div
                                key={payment.id}
                                className={[
                                  "rounded-2xl px-3 py-2 text-xs transition",
                                  payment.type === "Income"
                                    ? "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-100"
                                    : "bg-rose-50 text-rose-900 ring-1 ring-rose-100",
                                ].join(" ")}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate font-medium">
                                    {payment.title}
                                  </span>
                                  <span className="shrink-0 font-semibold tabular-nums">
                                    {formatCompactCurrency(
                                      Number(payment.amount || 0),
                                    )}
                                  </span>
                                </div>
                              </div>
                            ))}

                            {hiddenCount > 0 && (
                              <div className="pt-1 text-xs font-medium text-slate-500">
                                + ещё {hiddenCount}
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-4 text-center text-xs font-medium text-slate-400 transition group-hover:border-blue-200 group-hover:bg-blue-50/50 group-hover:text-blue-600">
                          Добавить платёж
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* RIGHT DRAWER */}
      <Transition appear show={isDrawerOpen} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-50"
          onClose={safeCloseDrawer}
          initialFocus={closeBtnRef}
        >
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-250"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-[#06101f]/55 backdrop-blur-sm" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-hidden">
            <div className="absolute inset-0 overflow-hidden">
              <div className="pointer-events-none fixed inset-y-0 right-0 flex w-full max-w-full pl-6 sm:pl-10">
                <Transition.Child
                  as={Fragment}
                  enter="transform transition ease-out duration-300"
                  enterFrom="translate-x-full"
                  enterTo="translate-x-0"
                  leave="transform transition ease-in duration-200"
                  leaveFrom="translate-x-0"
                  leaveTo="translate-x-full"
                >
                  <Dialog.Panel className="pointer-events-auto ml-auto h-full w-screen max-w-2xl">
                    <div className="flex h-full flex-col border-l border-slate-200 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.04),0_24px_80px_-28px_rgba(15,23,42,0.45)]">
                      <div className="app-hero-surface border-b border-slate-200 px-6 py-5 text-white">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-100/80">
                              {drawerMode === "list"
                                ? "Платежи по дате"
                                : editing
                                  ? "Редактирование"
                                  : "Добавить платёж"}
                            </div>

                            <Dialog.Title className="text-xl font-semibold">
                              {drawerMode === "list"
                                ? selectedDateLabel || "Платежи"
                                : editing
                                  ? "Изменить платёж"
                                  : "Добавить платёж"}
                            </Dialog.Title>

                            <p className="mt-1 text-sm text-blue-100/85">
                              {drawerMode === "list"
                                ? "Управляйте списаниями и поступлениями за выбранный день."
                                : "Заполните поля и сохраните операцию."}
                            </p>
                          </div>

                          <button
                            ref={closeBtnRef}
                            type="button"
                            onClick={safeCloseDrawer}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-slate-900/10 text-white transition hover:bg-slate-900/15"
                            aria-label="Закрыть"
                          >
                            <CloseIcon className="h-5 w-5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto bg-[#f8fafc] px-6 py-6">
                        {drawerMode === "list" && (
                          <div className="space-y-5">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <MiniSummaryCard
                                label="Сальдо"
                                value={formatCurrency(selectedDayTotals.income)}
                                tone="emerald"
                              />
                              <MiniSummaryCard
                                label="Сальдо"
                                value={formatCurrency(
                                  selectedDayTotals.expense,
                                )}
                                tone="rose"
                              />
                              <MiniSummaryCard
                                label="Сальдо"
                                value={formatCurrency(selectedDayTotals.net)}
                                tone={
                                  selectedDayTotals.net >= 0 ? "blue" : "rose"
                                }
                              />
                            </div>

                            <div className="flex items-center justify-between gap-3">
                              <div className="text-sm text-slate-500">
                                Операций:{" "}
                                <span className="font-semibold text-slate-900">
                                  {selectedDayTotals.count}
                                </span>
                              </div>

                              {selectedDate && (
                                <button
                                  type="button"
                                  onClick={() => openCreateOnDay(selectedDate)}
                                  className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                                >
                                  <PlusIcon className="h-4 w-4" />
                                  Добавить платёж
                                </button>
                              )}
                            </div>

                            {selectedDayPayments.length === 0 ? (
                              <div className="rounded-[24px] border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
                                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                                  <CalendarIcon className="h-6 w-6" />
                                </div>
                                <h3 className="text-lg font-semibold text-slate-900">
                                  На этот день операций пока нет
                                </h3>
                                <p className="mt-2 text-sm text-slate-500">
                                  Создайте первый платёж, чтобы заполнить
                                  календарь.
                                </p>

                                {selectedDate && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openCreateOnDay(selectedDate)
                                    }
                                    className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                                  >
                                    <PlusIcon className="h-4 w-4" />
                                    Создать платёж
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-3">
                                {selectedDayPayments.map((payment) => {
                                  const isIncome = payment.type === "Income";

                                  return (
                                    <div
                                      key={payment.id}
                                      className={[
                                        "overflow-hidden rounded-[24px] border bg-white p-4 shadow-sm transition hover:shadow-md",
                                        isIncome
                                          ? "border-emerald-100"
                                          : "border-rose-100",
                                      ].join(" ")}
                                    >
                                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                        <div className="min-w-0 flex-1">
                                          <div className="mb-2 flex flex-wrap items-center gap-2">
                                            <span
                                              className={[
                                                "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                                isIncome
                                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                                                  : "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
                                              ].join(" ")}
                                            >
                                              {isIncome ? "Доход" : "Расход"}
                                            </span>

                                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                                              {payment.paymentDate ||
                                                payment.date}
                                            </span>
                                          </div>

                                          <div className="truncate text-base font-semibold text-slate-900">
                                            {payment.title}
                                          </div>

                                          <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-600 sm:grid-cols-2">
                                            <div className="rounded-2xl bg-slate-50 px-3 py-2">
                                              <span className="text-slate-400">
                                                Контрагент:
                                              </span>{" "}
                                              <span className="font-medium text-slate-800">
                                                {getContractorName(
                                                  payment.contractors,
                                                )}
                                              </span>
                                            </div>

                                            <div className="rounded-2xl bg-slate-50 px-3 py-2">
                                              <span className="text-slate-400">
                                                Счёт:
                                              </span>{" "}
                                              <span className="font-medium text-slate-800">
                                                {getAccountName(
                                                  payment.account,
                                                )}
                                              </span>
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
                                          <div
                                            className={[
                                              "text-2xl font-semibold tabular-nums",
                                              isIncome
                                                ? "text-emerald-600"
                                                : "text-rose-600",
                                            ].join(" ")}
                                          >
                                            {isIncome ? "+" : "-"}{" "}
                                            {formatCurrency(
                                              Number(payment.amount || 0),
                                            )}
                                          </div>

                                          <div className="flex items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() => openEdit(payment)}
                                              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                            >
                                              <PencilIcon className="h-4 w-4" />
                                              Изменить
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleDelete(payment.id)
                                              }
                                              className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100"
                                            >
                                              <TrashIcon className="h-4 w-4" />
                                              Удалить
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {drawerMode === "form" && (
                          <div className="space-y-5">
                            <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
                              <div className="mb-4 text-sm font-semibold text-slate-900">
                                Тип операции
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm({ ...form, type: "Income" })
                                  }
                                  className={[
                                    "rounded-2xl border px-4 py-3 text-sm font-semibold transition",
                                    form.type === "Income"
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm"
                                      : "border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/60",
                                  ].join(" ")}
                                >
                                  Доход
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm({ ...form, type: "Expense" })
                                  }
                                  className={[
                                    "rounded-2xl border px-4 py-3 text-sm font-semibold transition",
                                    form.type === "Expense"
                                      ? "border-rose-200 bg-rose-50 text-rose-700 shadow-sm"
                                      : "border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:bg-rose-50/60",
                                  ].join(" ")}
                                >
                                  Расход
                                </button>
                              </div>
                            </div>

                            <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
                              <div className="mb-4 text-sm font-semibold text-slate-900">
                                Основные данные
                              </div>

                              <div className="space-y-4">
                                <Field label="Название операции">
                                  <input
                                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    placeholder="Например: Оплата поставщику"
                                    value={form.title || ""}
                                    onChange={(event) =>
                                      setForm({
                                        ...form,
                                        title: event.target.value,
                                      })
                                    }
                                  />
                                </Field>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                  <Field label="Сумма">
                                    <input
                                      type="number"
                                      className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                      placeholder="0"
                                      value={form.amount ?? ""}
                                      onChange={(event) =>
                                        setForm({
                                          ...form,
                                          amount: Number(event.target.value),
                                        })
                                      }
                                    />
                                  </Field>

                                  <Field label="Дата">
                                    <input
                                      type="date"
                                      className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                      value={form.date || ""}
                                      onChange={(event) =>
                                        setForm({
                                          ...form,
                                          date: event.target.value,
                                        })
                                      }
                                    />
                                  </Field>
                                </div>
                              </div>
                            </div>

                            <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
                              <div className="mb-4 text-sm font-semibold text-slate-900">
                                Реквизиты
                              </div>

                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label="Счёт">
                                  <select
                                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    value={form.account || ""}
                                    onChange={(event) =>
                                      setForm({
                                        ...form,
                                        account: event.target.value,
                                      })
                                    }
                                  >
                                    <option value="">Выберите счёт</option>
                                    {accounts.map((account) => (
                                      <option
                                        key={account.id}
                                        value={account.id}
                                      >
                                        {account.name}
                                      </option>
                                    ))}
                                  </select>
                                </Field>

                                <Field label="Контрагент">
                                  <select
                                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    value={form.contractors || ""}
                                    onChange={(event) =>
                                      setForm({
                                        ...form,
                                        contractors: event.target.value,
                                      })
                                    }
                                  >
                                    <option value="">
                                      Выберите контрагента
                                    </option>
                                    {contractors.map((contractor) => (
                                      <option
                                        key={contractor.id}
                                        value={contractor.id}
                                      >
                                        {contractor.name}
                                      </option>
                                    ))}
                                  </select>
                                </Field>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="border-t border-slate-200 bg-white px-6 py-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <button
                            type="button"
                            onClick={
                              drawerMode === "form" && selectedDate
                                ? () => {
                                    setDrawerMode("list");
                                    setEditing(null);
                                    setForm({
                                      date: selectedDate,
                                      type: "Expense",
                                    });
                                  }
                                : safeCloseDrawer
                            }
                            className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            {drawerMode === "form" && selectedDate
                              ? "Назад к списку"
                              : "Закрыть"}
                          </button>

                          {drawerMode === "form" && (
                            <button
                              type="button"
                              onClick={editing ? handleUpdate : handleCreate}
                              disabled={isFormInvalid}
                              className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {editing
                                ? "Сохранить изменения"
                                : "Создать платёж"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </Dialog.Panel>
                </Transition.Child>
              </div>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
}

/* ---------- UI PARTS ---------- */

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="mb-2 text-sm font-medium text-slate-700">{label}</div>
      {children}
    </label>
  );
}

function StatCard({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string;
  tone: "emerald" | "rose" | "blue" | "slate";
  icon: React.ReactNode;
}) {
  const toneMap = {
    emerald: {
      wrap: "bg-emerald-50 ring-1 ring-emerald-100",
      icon: "bg-emerald-100 text-emerald-700",
      label: "text-emerald-700",
      value: "text-emerald-950",
    },
    rose: {
      wrap: "bg-rose-50 ring-1 ring-rose-100",
      icon: "bg-rose-100 text-rose-700",
      label: "text-rose-700",
      value: "text-rose-950",
    },
    blue: {
      wrap: "bg-blue-50 ring-1 ring-blue-100",
      icon: "bg-blue-100 text-blue-700",
      label: "text-blue-700",
      value: "text-blue-950",
    },
    slate: {
      wrap: "bg-slate-50 ring-1 ring-slate-200",
      icon: "bg-slate-100 text-slate-700",
      label: "text-slate-600",
      value: "text-slate-950",
    },
  }[tone];

  return (
    <div className={`rounded-[24px] p-5 ${toneMap.wrap}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className={`text-sm font-medium ${toneMap.label}`}>{label}</div>
          <div
            className={`mt-2 text-2xl font-semibold tracking-tight ${toneMap.value}`}
          >
            {value}
          </div>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${toneMap.icon}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function MiniSummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "emerald" | "rose" | "blue";
}) {
  const map = {
    emerald: "border-emerald-100 bg-emerald-50 text-emerald-900",
    rose: "border-rose-100 bg-rose-50 text-rose-900",
    blue: "border-blue-100 bg-blue-50 text-blue-900",
  };

  return (
    <div className={`rounded-[22px] border p-4 ${map[tone]}`}>
      <div className="text-xs font-semibold uppercase tracking-[0.14em] opacity-70">
        {label}
      </div>
      <div className="mt-2 text-lg font-semibold">{value}</div>
    </div>
  );
}

/* ---------- HELPERS ---------- */

function formatCurrency(value: number) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function capitalize(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/* ---------- ICONS ---------- */

function CalendarIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M8 2v4M16 2v4M3 10h18M5 5h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    </svg>
  );
}

function WalletIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-8.5Z" />
      <path d="M16 12h5" />
      <circle cx="16" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ArrowUpIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M12 19V5" />
      <path d="M6 11l6-6 6 6" />
    </svg>
  );
}

function ArrowDownIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M12 5v14" />
      <path d="M18 13l-6 6-6-6" />
    </svg>
  );
}

function ChevronLeftIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

function ChevronRightIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function PlusIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function PencilIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M4 20h4l10.5-10.5a2.121 2.121 0 1 0-3-3L5.5 17v3Z" />
    </svg>
  );
}

function TrashIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M4 7h16" />
      <path d="M10 11v6M14 11v6" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
      <path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
    </svg>
  );
}

function CloseIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M6 6l12 12M18 6l-12 12" />
    </svg>
  );
}

function DotIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="12" cy="12" r="6" />
    </svg>
  );
}
