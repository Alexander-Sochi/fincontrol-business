import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import DDSTable from "./DDSTable";
import DDSQuarterlyTable from "./DDSQuarterlyTable";

const mocks = vi.hoisted(() => ({
  load: vi.fn(),
  balance: vi.fn(),
  accounts: vi.fn(),
}));
vi.mock("@/lib/dds", () => ({
  fetchDDSDataWithDate: mocks.load,
  fetchDDSDataByMonth: mocks.load,
  fetchDDSDataByYear: mocks.load,
  fetchDDSDataByAccount: mocks.load,
  fetchAccountsBalance: async () => ({ accounts: [] }),
  fetchAccountsBalanceWithDate: mocks.balance,
  fetchAccountsData: mocks.accounts,
}));
vi.mock("primereact/treetable", () => ({
  TreeTable: ({ value }: { value: unknown }) => (
    <div data-testid="report">{JSON.stringify(value)}</div>
  ),
}));
vi.mock("primereact/column", () => ({ Column: () => null }));
vi.mock("./Filters/Filters", () => ({
  default: ({
    onFiltersChange,
  }: {
    onFiltersChange: (filters: { accountId: string | null; month: string | null }) => void;
  }) => (
    <button onClick={() => onFiltersChange({ accountId: "account-1", month: "9" })}>
      Выбрать счёт и сентябрь
    </button>
  ),
}));
vi.mock("@/components/AccordionFilters/AccordionFilters", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/LoaderForTables/Loader", () => ({
  default: () => <div>Загрузка</div>,
}));
vi.mock("@/components/DateRangeYear/DateRangeYearFilter", () => ({
  default: ({
    onDateRangeChange,
  }: {
    onDateRangeChange: (from: Date, to: Date) => void;
  }) => (
    <button
      onClick={() =>
        onDateRangeChange(new Date(2025, 0, 1), new Date(2025, 11, 31))
      }
    >
      Изменить период
    </button>
  ),
}));

function report(name: string) {
  const income = { "2025-01-01": 100 };
  return {
    operating: {
      typeOfPayment_1: [{ categoryName: name, articles: [] }],
      typeOfPayment_2: [],
      income,
      consumption: {},
      totalIncome: 100,
      totalConsumption: 0,
    },
    financialReport: { operating: { income, consumption: {} } },
  };
}

for (const Component of [DDSTable, DDSQuarterlyTable]) {
  describe(Component.name, () => {
    beforeEach(() => {
      mocks.load.mockReset();
      mocks.balance.mockReset().mockResolvedValue({ accounts: [] });
      mocks.accounts.mockReset().mockResolvedValue([]);
      vi.spyOn(console, "error").mockImplementation(() => undefined);
    });
    afterEach(() => vi.restoreAllMocks());

    it("shows a month containing only movements with unknown direction", async () => {
      mocks.load.mockResolvedValue({
        unallocated: {
          typeOfPayment_1: [],
          typeOfPayment_2: [],
          income: {},
          consumption: {},
          unknownCount: { "2026-09": 1 },
          unknownAmount: { "2026-09": 150 },
        },
      });

      render(<Component />);

      expect(await screen.findByTestId("report")).toHaveTextContent("2026-09");
      expect(screen.getByText(/Неразнесено: 1 операция/)).toBeInTheDocument();
      expect(screen.getByText(/Без направления: 1/)).toBeInTheDocument();
    });

    it("ignores a late response for the previous period", async () => {
      let resolveOld!: (value: ReturnType<typeof report>) => void;
      mocks.load
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveOld = resolve;
            }),
        )
        .mockResolvedValueOnce(report("CURRENT"));
      render(<Component />);
      await waitFor(() => expect(mocks.load).toHaveBeenCalledTimes(1));
      fireEvent.click(screen.getByText("Изменить период"));
      expect(await screen.findByTestId("report")).toHaveTextContent("CURRENT");
      await act(async () => resolveOld(report("OUTDATED")));
      expect(screen.getByTestId("report")).toHaveTextContent("CURRENT");
      expect(screen.getByTestId("report")).not.toHaveTextContent("OUTDATED");
    });

    it("hides the old report after a failed period change and retries the selected period", async () => {
      mocks.load
        .mockResolvedValueOnce(report("OLD"))
        .mockRejectedValueOnce(new Error("Network failure"))
        .mockResolvedValueOnce(report("RECOVERED"));
      render(<Component />);
      expect(await screen.findByTestId("report")).toHaveTextContent("OLD");
      fireEvent.click(screen.getByText("Изменить период"));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Не удалось загрузить отчёт ДДС",
      );
      expect(screen.queryByTestId("report")).not.toBeInTheDocument();
      fireEvent.click(
        screen.getByRole("button", { name: "Повторить загрузку" }),
      );
      expect(await screen.findByTestId("report")).toHaveTextContent(
        "RECOVERED",
      );
      expect(mocks.load.mock.calls[2]).toEqual(mocks.load.mock.calls[1]);
    });

    it("combines the selected year, account, and month and shows only that account balance", async () => {
      mocks.load.mockResolvedValue({
        operating: {
          typeOfPayment_1: [],
          typeOfPayment_2: [],
          income: { "2025-09": 200 },
          consumption: { "2025-09": 0 },
        },
        technicalOperations: {
          typeOfPayment_1: [],
          typeOfPayment_2: [],
          income: { "2025-09": 0 },
          consumption: { "2025-09": 0 },
        },
        unallocated: {
          typeOfPayment_1: [],
          typeOfPayment_2: [],
          income: { "2025-09": 400 },
          consumption: { "2025-09": 100 },
          incomeCount: { "2025-09": 2 },
          consumptionCount: { "2025-09": 3 },
        },
      });
      mocks.balance.mockResolvedValue({
        accounts: [
          {
            accountId: "account-1",
            accountName: "Целевой счёт",
            balanceStatus: "unverified",
            start: [{ paymentDate: "2025-09", paymentAmount: 100 }],
            end: [{ paymentDate: "2025-09", paymentAmount: 600 }],
          },
          {
            accountId: "account-2",
            accountName: "Другой счёт",
            start: [{ paymentDate: "2025-09", paymentAmount: 999 }],
            end: [{ paymentDate: "2025-09", paymentAmount: 999 }],
          },
        ],
      });

      render(<Component />);
      expect(await screen.findByTestId("report")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Изменить период"));
      await waitFor(() => expect(mocks.load).toHaveBeenCalledTimes(2));
      fireEvent.click(screen.getByText("Выбрать счёт и сентябрь"));
      await waitFor(() => expect(mocks.load).toHaveBeenCalledTimes(3));

      const [dateFrom, dateTo, filters] = mocks.load.mock.calls[2];
      expect(dateFrom).toEqual(new Date(2025, 0, 1));
      expect(dateTo).toEqual(new Date(2025, 11, 31));
      expect(filters).toEqual({ accountId: "account-1", month: 9 });
      expect(mocks.balance.mock.calls[2]).toEqual([
        dateFrom,
        dateTo,
        "account-1",
      ]);
      expect(screen.getByTestId("report")).toHaveTextContent("Целевой счёт");
      expect(screen.getByTestId("report")).not.toHaveTextContent("Другой счёт");
      expect(screen.getByTestId("report")).toHaveTextContent("Неразнесено");
      expect(screen.getByTestId("report")).toHaveTextContent("Техническая деятельность");
      const nodes = JSON.parse(screen.getByTestId("report").textContent ?? "[]") as Array<{
        key: string;
        data: Record<string, number>;
      }>;
      expect(nodes.find((node) => node.key === "saldo")?.data["2025-09"]).toBe(500);
      expect(screen.getByText(/Неразнесено: 5 операций/)).toBeInTheDocument();
      expect(screen.getByText(/Поступления: 2 на/)).toBeInTheDocument();
      expect(screen.getByText(/Списания: 3 на/)).toBeInTheDocument();
      expect(screen.getByRole("note")).toHaveTextContent(
        "Остатки требуют сверки с банком",
      );
      expect(screen.getByText("Показать счета: 1")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Показать счета: 1"));
      expect(screen.getByRole("note")).toHaveTextContent("Целевой счёт");
    });

    it("does not show a partial company balance when one account has no amount", async () => {
      mocks.load.mockResolvedValue(report("CURRENT"));
      mocks.balance.mockResolvedValue({
        accounts: [
          {
            accountId: "account-1",
            accountName: "Счёт без остатка",
            start: [{ paymentDate: "2025-01-01", paymentAmount: null }],
            end: [{ paymentDate: "2025-01-01", paymentAmount: null }],
          },
          {
            accountId: "account-2",
            accountName: "Другой счёт",
            start: [{ paymentDate: "2025-01-01", paymentAmount: 100 }],
            end: [{ paymentDate: "2025-01-01", paymentAmount: 200 }],
          },
        ],
      });

      render(<Component />);
      const reportNode = await screen.findByTestId("report");
      const nodes = JSON.parse(reportNode.textContent ?? "[]") as Array<{
        key: string;
        data: Record<string, string | number>;
      }>;
      expect(nodes.find((node) => node.key === "period-startPeriod")?.data["2025-01-01"]).toBe("-");
      expect(nodes.find((node) => node.key === "period-endPeriod")?.data["2025-01-01"]).toBe("-");
    });
  });
}
