import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import XyzReport from "./XyzReport";
import type { XyzReportResponse } from "@/types/xyz";

const mocks = vi.hoisted(() => ({
  fetchXyzReport: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/xyz", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/xyz")>();
  return { ...actual, fetchXyzReport: mocks.fetchXyzReport };
});

const emptyReport: XyzReportResponse = {
  dateFrom: "2026-01-01T00:00:00",
  dateTo: "2026-03-31T00:00:00",
  interval: "week",
  bucketCount: 13,
  thresholds: { xMaxPercent: 10, yMaxPercent: 25 },
  totals: { X: 0, Y: 0, Z: 0 },
  rows: [],
};

describe("XYZ report states", () => {
  beforeEach(() => {
    mocks.fetchXyzReport.mockReset();
    mocks.replace.mockReset();
  });

  it("не загружает автоматически и показывает loading только после кнопки", async () => {
    let resolveRequest: (value: XyzReportResponse) => void = () => undefined;
    mocks.fetchXyzReport.mockImplementation(
      () => new Promise<XyzReportResponse>((resolve) => { resolveRequest = resolve; }),
    );
    render(<XyzReport />);

    expect(mocks.fetchXyzReport).not.toHaveBeenCalled();
    expect(screen.getByText("Отчёт ещё не сформирован")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Сформировать/i }));
    expect(await screen.findByTestId("xyz-state-loading")).toBeInTheDocument();

    resolveRequest(emptyReport);
    await waitFor(() => expect(screen.getByTestId("xyz-state-success")).toBeInTheDocument());
  });

  it("показывает пустой результат", async () => {
    mocks.fetchXyzReport.mockResolvedValue(emptyReport);
    render(<XyzReport />);
    fireEvent.click(screen.getByRole("button", { name: /Сформировать/i }));

    expect(await screen.findByText("За выбранный период нет данных")).toBeInTheDocument();
  });

  it("показывает полный текст ошибки и позволяет повторить загрузку", async () => {
    mocks.fetchXyzReport
      .mockRejectedValueOnce(new Error("Доступ запрещён: недостаточно прав для XYZ"))
      .mockResolvedValueOnce(emptyReport);
    render(<XyzReport />);
    fireEvent.click(screen.getByRole("button", { name: /Сформировать/i }));

    expect(await screen.findByText("Доступ запрещён: недостаточно прав для XYZ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Повторить загрузку/i }));
    await waitFor(() => expect(mocks.fetchXyzReport).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("За выбранный период нет данных")).toBeInTheDocument();
  });
});
