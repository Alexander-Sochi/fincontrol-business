"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useBankStatementSyncPolling } from "@/hooks/useBankStatementSyncPolling";
import type { BankStatementSyncOAuthStatus } from "@/lib/bankIntegrationApi";

const TOAST_ID = "bank-statement-sync";

const OAUTH_QUERY_PARAMS = [
  "status",
  "message",
  "provider",
  "bank",
  "statementSync",
  "syncJobId",
  "syncEtaSeconds",
];

function isStatementSyncOAuthStatus(
  value: string | null,
): value is BankStatementSyncOAuthStatus {
  return (
    value === "queued" ||
    value === "running" ||
    value === "succeeded" ||
    value === "failed" ||
    value === "unavailable"
  );
}

function parsePositiveInt(value: string | null) {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function formatEta(seconds: number | undefined) {
  if (!seconds) {
    return "несколько минут";
  }

  const minutes = Math.max(1, Math.ceil(seconds / 60));

  return `${minutes} мин.`;
}

function cleanOAuthQuery(router: ReturnType<typeof useRouter>) {
  const searchParams = new URLSearchParams(window.location.search);

  OAUTH_QUERY_PARAMS.forEach((param) => searchParams.delete(param));

  const nextSearch = searchParams.toString();
  const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
  router.replace(nextUrl, { scroll: false });
}

type BankStatementSyncOAuthHandlerProps = {
  onFinished?: () => void;
};

export function BankStatementSyncOAuthHandler({
  onFinished,
}: BankStatementSyncOAuthHandlerProps) {
  const router = useRouter();
  const handledRef = useRef(false);
  const lastToastStatusRef = useRef<string | null>(null);
  const [jobId] = useState(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const statementSync = searchParams.get("statementSync");

    if (statementSync !== "queued" && statementSync !== "running") {
      return undefined;
    }

    return parsePositiveInt(searchParams.get("syncJobId"));
  });
  const { status } = useBankStatementSyncPolling(jobId);

  useEffect(() => {
    if (handledRef.current || typeof window === "undefined") {
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const statementSync = searchParams.get("statementSync");

    if (!isStatementSyncOAuthStatus(statementSync)) {
      return;
    }

    handledRef.current = true;

    const syncEtaSeconds = parsePositiveInt(searchParams.get("syncEtaSeconds"));

    if (statementSync === "queued" || statementSync === "running") {
      toast.info(
        `Выписки загружаются. Это может занять примерно ${formatEta(syncEtaSeconds)}.`,
        { id: TOAST_ID },
      );
    }

    if (statementSync === "succeeded") {
      toast.success("Выписки загружены", { id: TOAST_ID });
      onFinished?.();
    }

    if (statementSync === "failed") {
      toast.error("Не удалось загрузить выписки. Попробуйте позже.", {
        id: TOAST_ID,
      });
      onFinished?.();
    }

    cleanOAuthQuery(router);
  }, [onFinished, router]);

  useEffect(() => {
    if (!status || lastToastStatusRef.current === status.status) {
      return;
    }

    lastToastStatusRef.current = status.status;

    if (status.status === "retry_scheduled") {
      toast.info(status.message || "Загрузка выписок ожидает повтора.", {
        id: TOAST_ID,
      });
      return;
    }

    if (status.status === "succeeded") {
      toast.success("Выписки загружены", { id: TOAST_ID });
      onFinished?.();
      return;
    }

    if (status.status === "failed" || status.status === "cancelled") {
      toast.error(
        status.message || "Не удалось загрузить выписки. Попробуйте позже.",
        { id: TOAST_ID },
      );
      onFinished?.();
      return;
    }

    if (status.message) {
      toast.info(status.message, { id: TOAST_ID });
    }
  }, [onFinished, status]);

  return null;
}
