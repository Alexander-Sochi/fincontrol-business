import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import BankReconciliationPage from "./page";

const mocks = vi.hoisted(() => ({ banks: vi.fn(), accounts: vi.fn(), compare: vi.fn() }));
vi.mock("@/lib/bankReconciliation", () => ({
  getReconciliationBanks: mocks.banks,
  getReconciliationAccounts: mocks.accounts,
  compareBankOperations: mocks.compare,
}));
vi.mock("@/components/Reports/FintechReportChrome", () => ({
  ReportHero: ({ title }: { title: string }) => <h1>{title}</h1>,
  ReportPill: () => null,
  ReportMetricsGrid: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ReportMetricCard: ({ label, value }: { label: string; value: string }) => <div>{label}: {value}</div>,
}));

beforeEach(() => {
  mocks.banks.mockReset().mockResolvedValue([
    { code: "tochka", name: "Точка Банк", connected: true, supported: true },
    { code: "tbank", name: "Т-Банк", connected: false, supported: false },
  ]);
  mocks.accounts.mockReset().mockResolvedValue([
    { accountNumber: "40802810807500012713", currency: "RUB", name: "Расчётный" },
  ]);
  mocks.compare.mockReset().mockResolvedValue({
    bankCode: "tochka",
    from: "2026-09-01",
    to: "2026-09-29",
    fetchedAtUtc: "2026-10-07T09:00:00Z",
    accounts: [],
    summary: {
      bankOperations: 2, platformOperations: 1, matched: 0,
      probableMatches: 1, different: 0, bankOnly: 1,
      platformOnly: 0, ambiguous: 0, pendingExcluded: 0,
    },
    rows: [
      {
        status: "bank_only", matchMethod: null, differences: [], platform: null,
        bank: {
          id: "source-1", accountNumber: "40802810807500012713",
          date: "2026-09-14", amount: 171000, direction: "Income",
          sourceOperationId: "source-1", documentNumber: "693",
          description: "Оплата", category: null,
        },
      },
      {
        status: "probable_match", matchMethod: "attributes", differences: [],
        bank: {
          id: "source-2", accountNumber: "40802810807500012713",
          date: "2026-09-15", amount: 82000, direction: "Income",
          sourceOperationId: "source-2", documentNumber: "694",
          description: "Услуги", category: null,
        },
        platform: {
          id: "local-2", accountNumber: "40802810807500012713",
          date: "2026-09-15", amount: 82000, direction: "Income",
          sourceOperationId: null, documentNumber: null,
          description: "Услуги", category: "Выручка",
        },
      },
    ],
  });
});

it("requests a fresh bank comparison and displays a bank-only operation", async () => {
  render(<BankReconciliationPage />);

  expect(await screen.findByRole("option", { name: "Точка Банк" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("С даты"), { target: { value: "2026-09-01" } });
  fireEvent.change(screen.getByLabelText("По дату"), { target: { value: "2026-09-29" } });
  fireEvent.click(screen.getByRole("button", { name: "Проверить" }));

  await waitFor(() => expect(mocks.compare).toHaveBeenCalledWith({
    bankCode: "tochka", from: "2026-09-01", to: "2026-09-29",
    accountNumber: undefined,
  }));
  expect(await screen.findByText("Только в банке")).toBeInTheDocument();
  expect(screen.getByText(/171\s*000,00 ₽/)).toBeInTheDocument();
  expect(screen.getByText("Нет операции")).toBeInTheDocument();
});

it("keeps probable matches visible for review and clears stale results when the period changes", async () => {
  render(<BankReconciliationPage />);
  await screen.findByRole("option", { name: "Точка Банк" });
  fireEvent.click(screen.getByRole("button", { name: "Проверить" }));

  expect(await screen.findByText("Вероятное совпадение")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Поиск операций"), { target: { value: "source-2" } });
  expect(screen.queryByText("Только в банке")).not.toBeInTheDocument();
  expect(screen.getByText("Вероятное совпадение")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("С даты"), { target: { value: "2026-08-01" } });
  expect(screen.queryByText("Вероятное совпадение")).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Сопоставление операций" })).not.toBeInTheDocument();
});

it("lets the user choose a bank account from the connected bank", async () => {
  render(<BankReconciliationPage />);
  const account = "40802810807500012713";
  expect(await screen.findByRole("option", { name: /40802810807500012713/ })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Банковский счёт"), { target: { value: account } });
  fireEvent.change(screen.getByLabelText("С даты"), { target: { value: "2026-09-01" } });
  fireEvent.change(screen.getByLabelText("По дату"), { target: { value: "2026-09-29" } });
  fireEvent.click(screen.getByRole("button", { name: "Проверить" }));

  await waitFor(() => expect(mocks.compare).toHaveBeenCalledWith({
    bankCode: "tochka", from: "2026-09-01", to: "2026-09-29",
    accountNumber: account,
  }));
});

it("requires a complete account number when manual entry is selected", async () => {
  mocks.accounts.mockRejectedValueOnce(new Error("Bank unavailable"));
  render(<BankReconciliationPage />);

  expect(await screen.findByText(/Список счетов не загрузился/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Банковский счёт"), { target: { value: "manual" } });
  fireEvent.change(screen.getByLabelText("С даты"), { target: { value: "2026-09-01" } });
  fireEvent.change(screen.getByLabelText("По дату"), { target: { value: "2026-09-29" } });
  fireEvent.click(screen.getByRole("button", { name: "Проверить" }));

  expect(screen.getByRole("alert")).toHaveTextContent("Номер счёта должен содержать 20 цифр.");
  expect(mocks.compare).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText("Номер счёта"), {
    target: { value: "40802810807500012713" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Проверить" }));
  await waitFor(() => expect(mocks.compare).toHaveBeenCalledWith({
    bankCode: "tochka", from: "2026-09-01", to: "2026-09-29",
    accountNumber: "40802810807500012713",
  }));
});
