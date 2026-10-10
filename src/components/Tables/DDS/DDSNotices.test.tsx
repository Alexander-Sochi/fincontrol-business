import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DDSBalanceNotice from "./DDSBalanceNotice";
import DDSUnallocatedSummary from "./DDSUnallocatedSummary";

describe("DDS notices", () => {
  it("keeps a long account list collapsed until requested", () => {
    const accounts = Array.from({ length: 18 }, (_, index) => ({
      accountName: `Счёт ${index + 1}`,
      balanceStatus: "unverified",
    }));
    render(<DDSBalanceNotice accounts={accounts} />);

    expect(screen.getByText("Показать счета: 18")).toBeInTheDocument();
    const disclosure = screen.getByRole("note").querySelector("details");
    expect(disclosure?.open).toBe(false);

    fireEvent.click(screen.getByText("Показать счета: 18"));
    expect(disclosure?.open).toBe(true);
    expect(screen.getByText("Счёт 18")).toBeVisible();
  });

  it("does not warn about zero unallocated operations", () => {
    const data = {
      typeOfPayment_1: [],
      typeOfPayment_2: [],
      totalIncome: 0,
      totalConsumption: 0,
      income: { "2026-10": 0 },
      consumption: { "2026-10": 0 },
      incomeCount: { "2026-10": 0 },
      consumptionCount: { "2026-10": 0 },
    };
    const { rerender } = render(
      <DDSUnallocatedSummary data={data} months={["2026-10"]} />,
    );
    expect(
      screen.queryByLabelText("Неразнесённые операции"),
    ).not.toBeInTheDocument();

    rerender(
      <DDSUnallocatedSummary
        data={{ ...data, consumption: { "2026-10": 500 } }}
        months={["2026-10"]}
      />,
    );
    expect(screen.getByLabelText("Неразнесённые операции")).toBeInTheDocument();
  });
});
