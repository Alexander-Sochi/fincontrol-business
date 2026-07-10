import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchABCWithDate } from "@/lib/abc";

describe("fetchABCWithDate", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns an empty report when the backend has no records for the period", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: "Не удалось получить данные ABC",
            details: {
              message:
                'Исключение: Ошибка: 404 - "Записей за период не найдено"',
              statusCode: 400,
            },
            backendStatus: 400,
            dateFrom: "2026-06-01",
            dateTo: "2026-06-30",
          }),
          { status: 400 },
        ),
      ),
    );

    await expect(
      fetchABCWithDate("Barcode", "2026-06-01", "2026-06-30", {
        tax: "0",
        kpiManager: "0",
        isUnit: false,
      }),
    ).resolves.toEqual({
      Items: [],
      Totals: null,
    });
  });

  it("treats a nested no-data response with a non-400 status as an empty report", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: "Не удалось получить данные ABC",
            details: {
              errors: [{ description: "За выбранный период нет данных" }],
            },
          }),
          { status: 404 },
        ),
      ),
    );

    await expect(
      fetchABCWithDate("Barcode", "2026-06-01", "2026-06-30", {
        tax: "0",
        kpiManager: "0",
        isUnit: false,
      }),
    ).resolves.toEqual({
      Items: [],
      Totals: null,
    });
  });
});
