import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BankApiError } from "@/lib/bankIntegrationApi";
import { useBankStatementSyncPolling } from "./useBankStatementSyncPolling";

const mocks = vi.hoisted(() => ({
  getBankStatementSyncStatus: vi.fn(),
}));

vi.mock("@/lib/bankIntegrationApi", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/bankIntegrationApi")>();

  return {
    ...actual,
    getBankStatementSyncStatus: mocks.getBankStatementSyncStatus,
  };
});

function createSyncStatus(status: "queued" | "running" | "succeeded") {
  return {
    jobId: 123,
    bankCode: "sber",
    status,
    message: null,
    progressPercent: status === "succeeded" ? 100 : 45,
    completedChunks: status === "succeeded" ? 11 : 5,
    totalChunks: 11,
    estimatedSecondsRemaining: status === "succeeded" ? 0 : 180,
    estimatedCompletionAt: "2026-07-12T10:30:00Z",
    nextRetryAt: null,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useBankStatementSyncPolling", () => {
  it("polls until terminal succeeded status", async () => {
    mocks.getBankStatementSyncStatus
      .mockResolvedValueOnce(createSyncStatus("queued"))
      .mockResolvedValueOnce(createSyncStatus("succeeded"));

    const { result } = renderHook(() => useBankStatementSyncPolling(123));

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.status?.status).toBe("queued");
    expect(result.current.isPolling).toBe(true);

    await act(async () => {
      vi.advanceTimersByTime(4000);
      await Promise.resolve();
    });

    expect(result.current.status?.status).toBe("succeeded");
    expect(result.current.isPolling).toBe(false);
    expect(mocks.getBankStatementSyncStatus).toHaveBeenCalledTimes(2);
  });

  it("stops polling on auth errors", async () => {
    mocks.getBankStatementSyncStatus.mockRejectedValueOnce(
      new BankApiError("Сессия истекла", 401),
    );

    const { result } = renderHook(() => useBankStatementSyncPolling(123));

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.error?.message).toBe("Сессия истекла");
    expect(result.current.isPolling).toBe(false);

    await act(async () => {
      vi.advanceTimersByTime(8000);
      await Promise.resolve();
    });

    expect(mocks.getBankStatementSyncStatus).toHaveBeenCalledTimes(1);
  });

  it("does not start without a job id", () => {
    const { result } = renderHook(() => useBankStatementSyncPolling());

    expect(result.current.status).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.isPolling).toBe(false);
    expect(mocks.getBankStatementSyncStatus).not.toHaveBeenCalled();
  });
});
