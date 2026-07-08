import { describe, expect, it } from "vitest";

import { getRussianCalendarDayInfo } from "@/lib/russianHolidays";

describe("getRussianCalendarDayInfo", () => {
  it("detects official Russian public holidays", () => {
    const day = getRussianCalendarDayInfo("2026-01-01");

    expect(day.kind).toBe("official-holiday");
    expect(day.isOfficialHoliday).toBe(true);
    expect(day.isPublicHoliday).toBe(true);
    expect(day.isNonWorkingDay).toBe(true);
    expect(day.holidayName).toBe("Новый год");
    expect(day.tooltip).toBe("Новый год");
  });

  it("keeps official holiday priority when the holiday is also a weekend", () => {
    const day = getRussianCalendarDayInfo("2026-03-08");

    expect(day.kind).toBe("official-holiday");
    expect(day.isSunday).toBe(true);
    expect(day.holidayName).toBe("Международный женский день");
  });

  it("detects transferred non-working days from the production calendar", () => {
    const day = getRussianCalendarDayInfo("2026-01-09");

    expect(day.kind).toBe("transferred-holiday");
    expect(day.isTransferredHoliday).toBe(true);
    expect(day.isNonWorkingDay).toBe(true);
    expect(day.holidayName).toBe("Перенесённый выходной с 03.01");
  });

  it("detects weekend days automatically", () => {
    const saturday = getRussianCalendarDayInfo("2026-02-28");
    const sunday = getRussianCalendarDayInfo("2026-03-01");

    expect(saturday.kind).toBe("saturday");
    expect(saturday.isWeekend).toBe(true);
    expect(sunday.kind).toBe("sunday");
    expect(sunday.isWeekend).toBe(true);
  });

  it("does not mark leap day as a holiday when it is a regular workday", () => {
    const day = getRussianCalendarDayInfo("2024-02-29");

    expect(day.dateISO).toBe("2024-02-29");
    expect(day.kind).toBe("workday");
    expect(day.isNonWorkingDay).toBe(false);
  });

  it("keeps shortened workdays separate from non-working holidays", () => {
    const day = getRussianCalendarDayInfo("2026-11-03");

    expect(day.kind).toBe("workday");
    expect(day.isShortenedWorkday).toBe(true);
    expect(day.isNonWorkingDay).toBe(false);
    expect(day.tooltip).toBe("Сокращённый рабочий день");
  });
});
