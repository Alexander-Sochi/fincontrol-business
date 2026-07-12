import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BankApiError } from "@/lib/bankIntegrationApi";
import {
  BANK_STATEMENT_SYNC_POLLING_INTERVAL_MS,
  useBankStatementSyncPolling,
} from "./useBankStatementSyncPolling";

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

function createSyncJob(status: "queued" | "running" | "succeeded") {
  return {
    id: "job-123",
    bankCode: "sber",
    syncType: "initial" as const,
    status,
    from: "2026-07-01T00:00:00Z",
    to: "2026-07-12T00:00:00Z",
    processedUntil: status === "succeeded" ? "2026-07-12T00:00:00Z" : null,
    progressPercent: status === "succeeded" ? 100 : 45,
    estimatedSeconds: 240,
    estimatedRemainingSeconds: status === "succeeded" ? 0 : 180,
    accountsProcessed: status === "succeeded" ? 2 : 1,
    operationsLoaded: status === "succeeded" ? 15 : 7,
    attempts: 1,
    maxAttempts: 3,
    errorMessage: null,
    requestedAt: "2026-07-12T10:00:00Z",
    startedAt: "2026-07-12T10:01:00Z",
    completedAt: status === "succeeded" ? "2026-07-12T10:05:00Z" : null,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useBankStatementSyncPolling", () => {
  it("polls by bank code until terminal succeeded status", async () => {
    mocks.getBankStatementSyncStatus
      .mockResolvedValueOnce({ jobs: [createSyncJob("queued")] })
      .mockResolvedValueOnce({ jobs: [createSyncJob("succeeded")] });

    const { result } = renderHook(() => useBankStatementSyncPolling("sber"));

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.status?.status).toBe("queued");
    expect(result.current.isPolling).toBe(true);

    await act(async () => {
      vi.advanceTimersByTime(BANK_STATEMENT_SYNC_POLLING_INTERVAL_MS);
      await Promise.resolve();
    });

    expect(result.current.status?.status).toBe("succeeded");
    expect(result.current.isPolling).toBe(false);
    expect(mocks.getBankStatementSyncStatus).toHaveBeenCalledTimes(2);
    expect(mocks.getBankStatementSyncStatus).toHaveBeenCalledWith(
      "sber",
      expect.any(AbortSignal),
    );
  });

  it("stops polling on auth errors", async () => {
    mocks.getBankStatementSyncStatus.mockRejectedValueOnce(
      new BankApiError("Сессия истекла", 401),
    );

    const { result } = renderHook(() => useBankStatementSyncPolling("sber"));

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.error?.message).toBe("Сессия истекла");
    expect(result.current.isPolling).toBe(false);

    await act(async () => {
      vi.advanceTimersByTime(BANK_STATEMENT_SYNC_POLLING_INTERVAL_MS * 2);
      await Promise.resolve();
    });

    expect(mocks.getBankStatementSyncStatus).toHaveBeenCalledTimes(1);
  });

  it("stops without a visible status when backend has no active jobs", async () => {
    mocks.getBankStatementSyncStatus.mockResolvedValueOnce({ jobs: [] });

    const { result } = renderHook(() => useBankStatementSyncPolling("sber"));

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.status).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.isPolling).toBe(false);
  });

  it("does not start without a bank code", () => {
    const { result } = renderHook(() => useBankStatementSyncPolling());

    expect(result.current.status).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.isPolling).toBe(false);
    expect(mocks.getBankStatementSyncStatus).not.toHaveBeenCalled();
  });
});
