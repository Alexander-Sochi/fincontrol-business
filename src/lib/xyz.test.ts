import { afterEach, describe, expect, it, vi } from "vitest";

import {
  fetchXyzReport,
  filterXyzRows,
  formatXyzCv,
  normalizeXyzResponse,
  validateXyzPeriod,
} from "./xyz";
import type { XyzRow } from "@/types/xyz";

const rawResponse = {
  dateFrom: "2026-01-01T00:00:00",
  dateTo: "2026-03-31T00:00:00",
  interval: "week",
  bucketCount: "13",
  thresholds: { xMaxPercent: 10, yMaxPercent: 25 },
  totals: { x: 1, y: 2, z: 3 },
  rows: [
    {
      key: { barcode: 123, subjectName: "Футболки", saName: "ART-123", tsName: "L" },
      totalSales: "120",
      totalReturns: 5,
      averageSales: "9,23",
      standardDeviation: 1.18,
      coefficientOfVariation: null,
      category: "y",
      buckets: [{ dateFrom: "2026-01-01", dateTo: "2026-01-07", sales: 9, returns: 1 }],
    },
  ],
};

describe("XYZ response helpers", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("преобразует backend-ответ в типизированную модель и сохраняет null CV", () => {
    const result = normalizeXyzResponse(rawResponse);

    expect(result.bucketCount).toBe(13);
    expect(result.totals).toEqual({ X: 1, Y: 2, Z: 3 });
    expect(result.rows[0]).toMatchObject({
      category: "Y",
      totalSales: 120,
      averageSales: 9.23,
      coefficientOfVariation: null,
      key: { barcode: "123" },
    });
  });

  it("проверяет минимальный период для дня, недели и календарного месяца", () => {
    expect(validateXyzPeriod("2026-01-01", "2026-01-02", "Day")).toContain("3 дней");
    expect(validateXyzPeriod("2026-01-01", "2026-01-20", "Week")).toContain("21 дня");
    expect(validateXyzPeriod("2026-01-01", "2026-03-31", "Month")).toBeNull();
    expect(validateXyzPeriod("2026-01-31", "2026-04-28", "Month")).toContain("3 календарных месяцев");
    expect(validateXyzPeriod("2026-01-01", "2025-12-31", "Day")).toContain("раньше");
  });

  it("фильтрует по X/Y/Z и ищет по товарным полям", () => {
    const base = normalizeXyzResponse(rawResponse).rows[0];
    const rows: XyzRow[] = [
      { ...base, category: "X", key: { ...base.key, barcode: "111", subjectName: "Майка" } },
      { ...base, category: "Y", key: { ...base.key, saName: "SPECIAL" } },
      { ...base, category: "Z", key: { ...base.key, barcode: "333" } },
    ];

    expect(filterXyzRows(rows, "Y", "")).toEqual([rows[1]]);
    expect(filterXyzRows(rows, "All", "special")).toEqual([rows[1]]);
    expect(filterXyzRows(rows, "Z", "333")).toEqual([rows[2]]);
  });

  it("показывает «Нет продаж» для null CV", () => {
    expect(formatXyzCv(null)).toBe("Нет продаж");
    expect(formatXyzCv(12.78)).toContain("12,78");
  });

  it("отправляет корректные query-параметры и сохраняет backend message", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(rawResponse), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: "Период слишком короткий: требуется 21 день" }), { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);

    await fetchXyzReport({ dateFrom: "2026-01-01", dateTo: "2026-03-31", interval: "Week" });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/xyz/period?dateFrom=2026-01-01&dateTo=2026-03-31&interval=Week");

    await expect(fetchXyzReport({ dateFrom: "2026-01-01", dateTo: "2026-01-10", interval: "Week" })).rejects.toEqual(
      expect.objectContaining({ status: 400, message: "Период слишком короткий: требуется 21 день" }),
    );
  });
});
