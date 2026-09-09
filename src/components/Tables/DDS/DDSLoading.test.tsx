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

const mocks = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@/lib/dds", () => ({
  fetchDDSDataWithDate: mocks.load,
  fetchDDSDataByMonth: mocks.load,
  fetchDDSDataByYear: mocks.load,
  fetchDDSDataByAccount: mocks.load,
  fetchAccountsBalance: async () => ({ accounts: [] }),
  fetchAccountsData: async () => [],
}));
vi.mock("primereact/treetable", () => ({
  TreeTable: ({ value }: { value: unknown }) => (
    <div data-testid="report">{JSON.stringify(value)}</div>
  ),
}));
vi.mock("primereact/column", () => ({ Column: () => null }));
vi.mock("./Filters/Filters", () => ({ default: () => null }));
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
      vi.spyOn(console, "error").mockImplementation(() => undefined);
    });
    afterEach(() => vi.restoreAllMocks());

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
  });
}
