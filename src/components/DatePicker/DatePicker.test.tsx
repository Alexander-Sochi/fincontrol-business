import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { DateRange } from "react-day-picker";
import { describe, expect, it, vi } from "vitest";

import DatePicker from "./DatePicker";
import DateRangePicker from "./DateRangePicker";

function currentMonthDay(name: string) {
  return screen
    .getAllByRole("gridcell", { name })
    .find((button) => !button.classList.contains("day-outside"));
}

describe("единые календари", () => {
  it("показывает дату в dd.MM.yyyy и выбирает одну дату", () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        aria-label="Дата операции"
        field={{ value: new Date(2026, 0, 15), onChange }}
      />,
    );

    expect(screen.getByRole("button", { name: "Дата операции" })).toHaveTextContent(
      "15.01.2026",
    );

    fireEvent.click(screen.getByRole("button", { name: "Дата операции" }));
    fireEvent.click(currentMonthDay("20")!);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({}),
    );
    expect(onChange.mock.calls[0][0]).toEqual(new Date(2026, 0, 20));
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("использует русские месяцы, русские дни недели и переключает месяц", () => {
    render(
      <DatePicker
        aria-label="Дата операции"
        field={{ value: new Date(2026, 0, 15), onChange: vi.fn() }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Дата операции" }));
    const calendar = screen.getByRole("grid").closest(".rdp") as HTMLElement;

    expect(within(calendar).getByText(/январь 2026/i)).toBeInTheDocument();
    expect(
      within(calendar)
        .getAllByRole("columnheader")
        .map((item) => item.textContent),
    ).toEqual(["пн", "вт", "ср", "чт", "пт", "сб", "вс"]);

    fireEvent.click(screen.getByRole("button", { name: "Следующий месяц" }));
    expect(within(calendar).getByText(/февраль 2026/i)).toBeInTheDocument();
  });

  it("выбирает и сбрасывает период", () => {
    function RangeExample() {
      const [range, setRange] = useState<DateRange | undefined>({
        from: new Date(2026, 0, 10),
      });

      return <DateRangePicker value={range} onChange={setRange} />;
    }

    render(<RangeExample />);

    fireEvent.click(screen.getByRole("button", { name: "Выберите период" }));
    fireEvent.click(currentMonthDay("15")!);
    expect(screen.getByRole("button", { name: "Выберите период" })).toHaveTextContent(
      "10.01.2026 — 15.01.2026",
    );

    fireEvent.click(screen.getByRole("button", { name: "Выберите период" }));
    fireEvent.click(screen.getByRole("button", { name: "Сбросить" }));
    expect(screen.getByRole("button", { name: "Выберите период" })).toHaveTextContent(
      "Выберите период",
    );
  });
});
