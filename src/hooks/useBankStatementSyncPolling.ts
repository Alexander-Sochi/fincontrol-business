"use client";

import { useEffect, useState } from "react";

import {
  BankApiError,
  getBankStatementSyncStatus,
  type BankStatementSyncStatus,
} from "@/lib/bankIntegrationApi";

const POLLING_INTERVAL_MS = 4000;
const TERMINAL_STATUSES = new Set(["succeeded", "failed", "cancelled"]);

export type BankStatementSyncPollingState = {
  status: BankStatementSyncStatus | null;
  error: Error | null;
  isPolling: boolean;
};

export function isTerminalBankStatementSyncStatus(status: string) {
  return TERMINAL_STATUSES.has(status);
}

export function useBankStatementSyncPolling(
  jobId?: number,
): BankStatementSyncPollingState {
  const [status, setStatus] = useState<BankStatementSyncStatus | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  useEffect(() => {
    if (!jobId) {
      return;
    }

    const abortController = new AbortController();
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    const stopPolling = () => {
      stopped = true;
      setIsPolling(false);
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };

    const poll = async () => {
      if (stopped) {
        return;
      }

      setIsPolling(true);

      try {
        const nextStatus = await getBankStatementSyncStatus(
          jobId,
          abortController.signal,
        );

        if (stopped) {
          return;
        }

        setStatus(nextStatus);
        setError(null);

        if (isTerminalBankStatementSyncStatus(nextStatus.status)) {
          stopPolling();
          return;
        }

        timeoutId = setTimeout(poll, POLLING_INTERVAL_MS);
      } catch (caught) {
        if (stopped || abortController.signal.aborted) {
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

        timeoutId = setTimeout(poll, POLLING_INTERVAL_MS);
      }
    };

    void poll();

    return () => {
      stopped = true;
      abortController.abort();
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [jobId]);

  return { status, error, isPolling };
}
