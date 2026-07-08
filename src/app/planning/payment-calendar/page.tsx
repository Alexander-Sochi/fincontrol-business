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
import DatePicker from "@/components/DatePicker/DatePicker";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { formatApiDate, formatDisplayDate, parseApiDate } from "@/lib/date";
import {
  RussianCalendarDayInfo,
  getRussianCalendarDayInfo,
} from "@/lib/russianHolidays";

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

  const calendarViewDays = useMemo(
    () =>
      calendar.map((day) => {
        const dateISO = DateTime.fromJSDate(day.date).toISODate() ?? "";
        const dayInfo = getRussianCalendarDayInfo(day.date);
        const dayPayments = getPaymentsByDate(payments, day.date);
        const income = dayPayments
          .filter((payment) => payment.type === "Income")
          .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
        const expense = dayPayments
          .filter((payment) => payment.type === "Expense")
          .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

        return {
          ...day,
          dateISO,
          dayInfo,
          payments: dayPayments,
          income,
          expense,
          isToday: DateTime.fromJSDate(day.date).hasSame(
            DateTime.local(),
            "day",
          ),
        };
      }),
    [calendar, payments],
  );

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
      setLoadError(
        "Не удалось сохранить изменения платежа. Попробуйте ещё раз.",
      );
    }
  }

  async function handleDelete(id: string) {
    const payment = payments.find((item) => item.id === id);
    const confirmed = window.confirm(
      `Удалить платёж${payment?.title ? ` «${payment.title}»` : ""}? Это действие нельзя отменить.`,
    );
    if (!confirmed) return;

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

  function openCreateForVisibleMonth() {
    const today = DateTime.local();
    const visibleMonth = DateTime.fromJSDate(currentDate);
    const date =
      selectedDate &&
      DateTime.fromISO(selectedDate).hasSame(visibleMonth, "month")
        ? selectedDate
        : today.hasSame(visibleMonth, "month")
          ? today.toISODate()
          : visibleMonth.startOf("month").toISODate();

    if (date) openCreateOnDay(date);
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
    <div className="space-y-4 pb-8 text-slate-900 min-[1450px]:space-y-5">
      <ReportHero
        eyebrow="Планирование · Платёжный календарь"
        title="Планируйте движение денег без кассовых разрывов"
        description="Соберите будущие поступления и списания в одном календаре, чтобы заранее видеть нагрузку на денежный поток."
        pills={
          <>
            <ReportPill
              icon={<CalendarIcon className="h-4 w-4" />}
              label={monthLabel}
            />
            <ReportPill
              icon={<WalletIcon className="h-4 w-4" />}
              label={`${monthStats.operations} операций`}
              accent="blue"
            />
            <ReportPill
              icon={<DotIcon className="h-4 w-4" />}
              label={`${monthStats.activeDays} активных дней`}
              accent="emerald"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Поступления"
          value={formatCurrency(monthStats.income)}
          description="Запланировано на выбранный месяц"
          tone="emerald"
          icon={<ArrowUpIcon className="h-5 w-5" />}
        />
        <ReportMetricCard
          label="Списания"
          value={formatCurrency(monthStats.expense)}
          description="Предстоящая нагрузка на счета"
          tone="rose"
          icon={<ArrowDownIcon className="h-5 w-5" />}
        />
        <ReportMetricCard
          label="Чистый денежный поток"
          value={formatCurrency(monthStats.net)}
          description={
            monthStats.net >= 0
              ? "Поступления покрывают списания"
              : "Списания превышают поступления"
          }
          tone={monthStats.net >= 0 ? "blue" : "rose"}
          icon={<WalletIcon className="h-5 w-5" />}
        />
        <ReportMetricCard
          label="Плотность планирования"
          value={`${monthStats.activeDays} из ${DateTime.fromJSDate(currentDate).daysInMonth ?? 0} дней`}
          description={`${monthStats.operations} операций в календаре`}
          tone="slate"
          icon={<CalendarIcon className="h-5 w-5" />}
        />
      </ReportMetricsGrid>

      {loadError ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900 shadow-[0_18px_40px_-34px_rgba(180,83,9,0.35)]">
          {loadError}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-[20px] border border-slate-200/80 bg-white shadow-[0_24px_70px_-38px_rgba(15,23,42,0.3)] min-[1450px]:rounded-[24px] min-[1920px]:rounded-[28px]">
        <div className="border-b border-slate-200/80 bg-[linear-gradient(180deg,#ffffff,#f8fafc)] px-3.5 py-3.5 sm:px-5 sm:py-4 min-[1450px]:px-6 min-[1450px]:py-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-600 xl:text-[11px]">
                План движения денег
              </div>
              <h2 className="mt-1 text-lg font-semibold capitalize text-slate-950 sm:text-xl min-[1450px]:text-2xl">
                {monthLabel}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Поступления
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Списания
                </span>
                <span>Нажмите на день, чтобы открыть операции</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                <button
                  type="button"
                  aria-label="Предыдущий месяц"
                  onClick={() => changeMonth(-1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <ChevronLeftIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goToToday}
                  className="h-9 border-x border-slate-100 px-3 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  Сегодня
                </button>
                <button
                  type="button"
                  aria-label="Следующий месяц"
                  onClick={() => changeMonth(1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <ChevronRightIcon className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={openCreateForVisibleMonth}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#0f172a,#1e3a8a)] px-4 text-xs font-semibold text-white shadow-[0_16px_30px_-20px_rgba(30,58,138,0.8)] transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                <PlusIcon className="h-4 w-4" />
                Запланировать платёж
              </button>
            </div>
          </div>
        </div>

        <div className="p-2.5 sm:p-3 min-[1450px]:p-4">
          <div className="md:hidden">
            <div className="mb-1 grid grid-cols-7">
              {WEEK_DAYS.map((day) => (
                <div
                  key={day}
                  className={getWeekDayHeaderClasses(day, "mobile")}
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarViewDays.map((day, index) => {
                const isSelected = selectedDate === day.dateISO;
                const dayAriaLabel = getDayAriaLabel(
                  day.date,
                  day.dayInfo,
                  day.payments.length,
                );

                return (
                  <button
                    key={`${day.dateISO}-mobile-${index}`}
                    type="button"
                    onClick={() => handleDayClick(day)}
                    aria-label={dayAriaLabel}
                    title={day.dayInfo.tooltip}
                    className={[
                      "relative flex h-12 flex-col items-center justify-center rounded-xl border border-transparent text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                      getMobileDaySurfaceClasses(day.dayInfo, day.currentMonth),
                      isSelected
                        ? "z-10 border-blue-300 ring-2 ring-blue-500/75 ring-offset-1"
                        : "",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "inline-flex h-6 min-w-6 items-center justify-center gap-0.5 rounded-lg px-1.5",
                        day.isToday ? "bg-blue-600 text-white shadow-sm" : "",
                      ].join(" ")}
                    >
                      <span>{day.date.getDate()}</span>
                      {day.dayInfo.isPublicHoliday ? (
                        <span
                          className={
                            day.isToday ? "text-yellow-200" : "text-amber-500"
                          }
                        >
                          ★
                        </span>
                      ) : null}
                    </span>
                    {day.payments.length > 0 ? (
                      <span className="absolute bottom-1.5 flex gap-0.5">
                        {day.income > 0 ? (
                          <span className="h-1 w-1 rounded-full bg-emerald-500" />
                        ) : null}
                        {day.expense > 0 ? (
                          <span className="h-1 w-1 rounded-full bg-rose-500" />
                        ) : null}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2.5 text-center text-[11px] leading-5 text-slate-500">
              Цветные точки показывают дни с запланированными операциями.
            </div>
          </div>

          <div className="hidden md:block">
            <div className="grid grid-cols-7 rounded-t-2xl border border-b-0 border-slate-200 bg-slate-50/90">
              {WEEK_DAYS.map((day) => (
                <div
                  key={day}
                  className={getWeekDayHeaderClasses(day, "desktop")}
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-b-2xl border border-slate-200 bg-slate-200">
              {calendarViewDays.map((day, index) => {
                const isSelected = selectedDate === day.dateISO;
                const visiblePayments = day.payments.slice(0, 2);
                const hiddenCount =
                  day.payments.length - visiblePayments.length;
                const dayAriaLabel = getDayAriaLabel(
                  day.date,
                  day.dayInfo,
                  day.payments.length,
                );

                return (
                  <button
                    key={`${day.dateISO}-${index}`}
                    type="button"
                    onClick={() => handleDayClick(day)}
                    aria-label={dayAriaLabel}
                    title={day.dayInfo.tooltip}
                    className={[
                      "group relative min-h-[126px] min-w-0 overflow-hidden p-2.5 text-left transition focus:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 min-[1366px]:min-h-[142px] min-[1450px]:p-3",
                      getDesktopDaySurfaceClasses(
                        day.dayInfo,
                        day.currentMonth,
                      ),
                      isSelected
                        ? "z-10 shadow-[inset_0_0_0_999px_rgba(239,246,255,0.42)] ring-2 ring-inset ring-blue-500/75"
                        : "",
                    ].join(" ")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={[
                          "inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold",
                          day.isToday
                            ? "bg-blue-600 text-white shadow-sm"
                            : getDateBadgeTextClasses(
                                day.dayInfo,
                                day.currentMonth,
                              ),
                        ].join(" ")}
                      >
                        <span>{day.date.getDate()}</span>
                        {day.dayInfo.isPublicHoliday ? (
                          <span
                            className={
                              day.isToday ? "text-yellow-200" : "text-amber-500"
                            }
                          >
                            ★
                          </span>
                        ) : null}
                      </span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 opacity-0 transition group-hover:bg-white group-hover:text-blue-600 group-hover:opacity-100">
                        <PlusIcon className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    {day.payments.length ? (
                      <div className="mt-2 space-y-1.5">
                        <div className="flex flex-wrap gap-1">
                          {day.income > 0 ? (
                            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 min-[1450px]:text-[10px]">
                              +{formatCompactCurrency(day.income)}
                            </span>
                          ) : null}
                          {day.expense > 0 ? (
                            <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[9px] font-semibold text-rose-700 min-[1450px]:text-[10px]">
                              −{formatCompactCurrency(day.expense)}
                            </span>
                          ) : null}
                        </div>
                        {visiblePayments.map((payment) => (
                          <div
                            key={payment.id}
                            className="flex min-w-0 items-center gap-1.5 text-[10px] text-slate-600 min-[1450px]:text-[11px]"
                          >
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${payment.type === "Income" ? "bg-emerald-500" : "bg-rose-500"}`}
                            />
                            <span className="truncate">{payment.title}</span>
                          </div>
                        ))}
                        {hiddenCount > 0 ? (
                          <div className="text-[10px] font-medium text-blue-600">
                            Ещё {hiddenCount}
                          </div>
                        ) : null}
                      </div>
                    ) : day.currentMonth ? (
                      <div className="mt-8 text-[10px] text-slate-300 opacity-0 transition group-hover:opacity-100">
                        Добавить операцию
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
          <CalendarLegend />
        </div>
      </section>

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
                  <Dialog.Panel className="pointer-events-auto ml-auto h-full w-screen max-w-xl">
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

                      <div className="flex-1 overflow-y-auto bg-slate-50/90 px-3.5 py-4 sm:px-5 sm:py-5">
                        {drawerMode === "list" && (
                          <div className="space-y-5">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <MiniSummaryCard
                                label="Поступления"
                                value={formatCurrency(selectedDayTotals.income)}
                                tone="emerald"
                              />
                              <MiniSummaryCard
                                label="Списания"
                                value={formatCurrency(
                                  selectedDayTotals.expense,
                                )}
                                tone="rose"
                              />
                              <MiniSummaryCard
                                label="Итог дня"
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
                                        "overflow-hidden rounded-[20px] border bg-white p-4 shadow-[0_16px_34px_-28px_rgba(15,23,42,0.35)] transition hover:shadow-md",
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
                                              {formatPaymentDate(
                                                payment.paymentDate ||
                                                  payment.date,
                                              )}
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
                                    <DatePicker
                                      aria-label="Дата платежа"
                                      field={{
                                        value: parseApiDate(form.date),
                                        onChange: (date) =>
                                          setForm({
                                            ...form,
                                            date: date
                                              ? formatApiDate(date)
                                              : "",
                                          }),
                                      }}
                                      buttonClassName="h-12 w-full rounded-2xl bg-slate-50 px-4 sm:w-full"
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

function CalendarLegend() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-[11px] font-medium text-slate-600">
      <LegendItem label="Рабочий день">
        <span className="h-3.5 w-3.5 rounded-md border border-slate-200 bg-white" />
      </LegendItem>
      <LegendItem label="Суббота">
        <span className="relative h-3.5 w-3.5 overflow-hidden rounded-md border border-sky-100 bg-[linear-gradient(180deg,#f8fbff_0%,#ffffff_100%)] before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-sky-300/70" />
      </LegendItem>
      <LegendItem label="Воскресенье">
        <span className="relative h-3.5 w-3.5 overflow-hidden rounded-md border border-rose-100 bg-[linear-gradient(180deg,#fff9fb_0%,#ffffff_100%)] before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-rose-300/70" />
      </LegendItem>
      <LegendItem label="Госпраздник">
        <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-[9px] leading-none text-amber-500">
          ★
        </span>
      </LegendItem>
      <LegendItem label="Сегодня">
        <span className="h-3.5 w-3.5 rounded-md bg-blue-600" />
      </LegendItem>
      <LegendItem label="Выбрано">
        <span className="h-3.5 w-3.5 rounded-md border-2 border-blue-500 bg-blue-50" />
      </LegendItem>
      <LegendItem label="Есть платежи">
        <span className="inline-flex h-3.5 w-4 items-center justify-center gap-0.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        </span>
      </LegendItem>
    </div>
  );
}

function LegendItem({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {children}
      {label}
    </span>
  );
}

/* ---------- HELPERS ---------- */

function getDayAriaLabel(
  date: Date,
  dayInfo: RussianCalendarDayInfo,
  paymentsCount: number,
) {
  return [
    formatDisplayDate(date),
    getDayKindLabel(dayInfo),
    `операций: ${paymentsCount}`,
  ]
    .filter(Boolean)
    .join(", ");
}

function getDayKindLabel(dayInfo: RussianCalendarDayInfo) {
  if (dayInfo.tooltip) return dayInfo.tooltip;
  if (dayInfo.kind === "saturday") return "суббота";
  if (dayInfo.kind === "sunday") return "воскресенье";

  return "рабочий день";
}

function getWeekDayHeaderClasses(
  day: (typeof WEEK_DAYS)[number],
  viewport: "mobile" | "desktop",
) {
  const base =
    viewport === "mobile"
      ? "py-2 text-center text-[10px] font-semibold uppercase"
      : "border-r border-slate-200 px-2 py-2.5 text-center text-[10px] font-semibold uppercase tracking-[0.14em] last:border-r-0";

  if (day === "Сб") {
    return `${base} bg-sky-50/45 text-sky-600`;
  }

  if (day === "Вс") {
    return `${base} bg-rose-50/45 text-rose-600`;
  }

  return `${base} text-slate-400`;
}

function getMobileDaySurfaceClasses(
  dayInfo: RussianCalendarDayInfo,
  currentMonth: boolean,
) {
  if (!currentMonth) {
    return "bg-slate-50/80 text-slate-300";
  }

  switch (dayInfo.kind) {
    case "official-holiday":
    case "transferred-holiday":
      return "bg-[linear-gradient(135deg,#fffbeb_0%,#fff7ed_48%,#ffffff_100%)] text-amber-900 shadow-[inset_0_3px_0_rgba(252,211,77,0.55)] hover:bg-amber-50";
    case "saturday":
      return "bg-[linear-gradient(180deg,#f8fbff_0%,#ffffff_72%)] text-sky-800 shadow-[inset_0_3px_0_rgba(125,211,252,0.45)] hover:bg-sky-50/70";
    case "sunday":
      return "bg-[linear-gradient(180deg,#fff9fb_0%,#ffffff_72%)] text-rose-800 shadow-[inset_0_3px_0_rgba(253,164,175,0.45)] hover:bg-rose-50/70";
    default:
      return "bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700";
  }
}

function getDesktopDaySurfaceClasses(
  dayInfo: RussianCalendarDayInfo,
  currentMonth: boolean,
) {
  if (!currentMonth) {
    return "bg-slate-50/85 text-slate-300";
  }

  switch (dayInfo.kind) {
    case "official-holiday":
    case "transferred-holiday":
      return "bg-[linear-gradient(135deg,#fffbeb_0%,#fffaf0_52%,#ffffff_100%)] before:absolute before:inset-x-3 before:top-0 before:h-1 before:rounded-b-full before:bg-amber-300/65 hover:z-10 hover:bg-amber-50";
    case "saturday":
      return "bg-[linear-gradient(180deg,#f8fbff_0%,#ffffff_68%)] before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r-full before:bg-sky-300/60 hover:z-10 hover:bg-sky-50/60";
    case "sunday":
      return "bg-[linear-gradient(180deg,#fff9fb_0%,#ffffff_68%)] before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r-full before:bg-rose-300/60 hover:z-10 hover:bg-rose-50/60";
    default:
      return "bg-white hover:z-10 hover:bg-blue-50/40";
  }
}

function getDateBadgeTextClasses(
  dayInfo: RussianCalendarDayInfo,
  currentMonth: boolean,
) {
  if (!currentMonth) return "text-slate-300";

  switch (dayInfo.kind) {
    case "official-holiday":
    case "transferred-holiday":
      return "text-amber-900";
    case "saturday":
      return "text-sky-700";
    case "sunday":
      return "text-rose-700";
    default:
      return "text-slate-700";
  }
}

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

function formatPaymentDate(value?: string | null) {
  const date = parseApiDate(value);
  return date ? formatDisplayDate(date) : value || "Дата не указана";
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
