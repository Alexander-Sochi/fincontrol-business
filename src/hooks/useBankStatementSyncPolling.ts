"use client";

import { useCallback, useEffect, useState } from "react";

import {
  BankApiError,
  getBankStatementSyncStatus,
  type BankOAuthProvider,
  type BankStatementSyncJob,
  type BankStatementSyncStatusValue,
} from "@/lib/bankIntegrationApi";

export const BANK_STATEMENT_SYNC_POLLING_INTERVAL_MS = 6000;

const ACTIVE_STATUSES = new Set<BankStatementSyncStatusValue>([
  "queued",
  "running",
  "retrying",
]);
const TERMINAL_STATUSES = new Set<BankStatementSyncStatusValue>([
  "succeeded",
  "failed",
]);

export type BankStatementSyncPollingState = {
  status: BankStatementSyncJob | null;
  error: Error | null;
  isPolling: boolean;
  refresh: () => void;
};

export function isActiveBankStatementSyncStatus(
  status: BankStatementSyncStatusValue,
) {
  return ACTIVE_STATUSES.has(status);
}

export function isTerminalBankStatementSyncStatus(
  status: BankStatementSyncStatusValue,
) {
  return TERMINAL_STATUSES.has(status);
}

function getTimestamp(value: string | null | undefined) {
  if (!value) {
    return 0;
  }

  const timestamp = new Date(value).getTime();

  return Number.isFinite(timestamp) ? timestamp : 0;
}

function getNewestJob(jobs: BankStatementSyncJob[]) {
  return [...jobs].sort(
    (left, right) =>
      getTimestamp(right.requestedAt) - getTimestamp(left.requestedAt),
  )[0];
}

export function selectBankStatementSyncJob(
  jobs: BankStatementSyncJob[],
  trackedJobId: string | null,
) {
  if (trackedJobId) {
    const trackedJob = jobs.find((job) => job.id === trackedJobId);

    if (trackedJob) {
      return trackedJob;
    }
  }

  return (
    getNewestJob(
      jobs.filter((job) => isActiveBankStatementSyncStatus(job.status)),
    ) ?? null
  );
}

export function useBankStatementSyncPolling(
  bankCode?: BankOAuthProvider,
  initialJob?: BankStatementSyncJob | null,
): BankStatementSyncPollingState {
  const [status, setStatus] = useState<BankStatementSyncJob | null>(() =>
    bankCode ? (initialJob ?? null) : null,
  );
  const [error, setError] = useState<Error | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [refreshIndex, setRefreshIndex] = useState(0);

  const refresh = useCallback(() => {
    setRefreshIndex((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!bankCode) {
      setStatus(null);
      setError(null);
      setIsPolling(false);
      return;
    }

    const abortController = new AbortController();
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;
    let trackedJobId = initialJob?.id ?? null;

    const stopPolling = () => {
      stopped = true;
      setIsPolling(false);
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };

    if (initialJob) {
      queueMicrotask(() => {
        if (!stopped) {
          setStatus(initialJob);
        }
      });
    }

    const poll = async () => {
      if (stopped) {
        return;
      }

      setIsPolling(true);

      try {
        const response = await getBankStatementSyncStatus(
          bankCode,
          abortController.signal,
        );

        if (stopped) {
          return;
        }

        const jobs = Array.isArray(response.jobs) ? response.jobs : [];
        const nextStatus = selectBankStatementSyncJob(jobs, trackedJobId);

        setError(null);

        if (!nextStatus) {
          setStatus(null);
          stopPolling();
          return;
        }

        trackedJobId = nextStatus.id;
        setStatus(nextStatus);

        if (isTerminalBankStatementSyncStatus(nextStatus.status)) {
          stopPolling();
          return;
        }

        timeoutId = setTimeout(
          poll,
          BANK_STATEMENT_SYNC_POLLING_INTERVAL_MS,
        );
      } catch (caught) {
        if (stopped || abortController.signal.aborted) {
          return;
        }

        if (caught instanceof BankApiError && caught.status === 404) {
          setStatus(null);
          stopPolling();
          return;
        }

        const nextError =
          caught instanceof Error
            ? caught
            : new Error("Не удалось получить статус загрузки выписок.");

        setError(nextError);

        if (
          caught instanceof BankApiError &&
          (caught.status === 401 || caught.status === 403)
        ) {
          stopPolling();
          return;
        }

        timeoutId = setTimeout(
          poll,
          BANK_STATEMENT_SYNC_POLLING_INTERVAL_MS,
        );
      }
    };

    if (
      refreshIndex === 0 &&
      initialJob &&
      isTerminalBankStatementSyncStatus(initialJob.status)
    ) {
      return () => {
        stopped = true;
        abortController.abort();
      };
    }

    void poll();

    return () => {
      stopped = true;
      abortController.abort();
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [bankCode, initialJob, refreshIndex]);

  return { status, error, isPolling, refresh };
}
