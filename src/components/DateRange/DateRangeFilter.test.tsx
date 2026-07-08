import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import DateRangeFilter from "./DateRangeFilter";

describe("DateRangeFilter", () => {
  it("shows the initial period in the picker and resets back to it", () => {
    const onDateRangeChange = vi.fn();
    const initialDateFrom = new Date(2026, 5, 1);
    const initialDateTo = new Date(2026, 5, 30);

    render(
      <DateRangeFilter
        initialDateFrom={initialDateFrom}
        initialDateTo={initialDateTo}
        initialPreset="lastMonth"
        onDateRangeChange={onDateRangeChange}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Выберите период" }),
    ).toHaveTextContent("01.06.2026");
    expect(
      screen.getByRole("button", { name: "Выберите период" }),
    ).toHaveTextContent("30.06.2026");

    fireEvent.click(screen.getByRole("button", { name: "Сбросить" }));

    expect(onDateRangeChange).toHaveBeenCalledWith(
      initialDateFrom,
      initialDateTo,
    );
  });
});
