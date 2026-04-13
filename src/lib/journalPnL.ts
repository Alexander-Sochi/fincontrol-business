import { toast } from "sonner";

import {
  normalizeJournalProfitAndLossPayload,
  type NormalizedProfitAndLossPayload,
} from "@/lib/profitAndLoss";

const fetchProfitAndLoss = async (
  url: string,
  errorMessage: string,
): Promise<NormalizedProfitAndLossPayload> => {
  try {
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error("JournalPnL fetch error:", response.status, errorText);
      throw new Error(errorMessage);
    }

    return normalizeJournalProfitAndLossPayload(await response.json());
  } catch (error) {
    toast.error(errorMessage);
    console.error(error);
    throw error;
  }
};

export const fetchProfitAndLossCash = async (
  dateFrom: string,
  dateTo: string,
) =>
  fetchProfitAndLoss(
    `/api/journalPnL/GetCashMethodByDate?dateFrom=${dateFrom}&dateTo=${dateTo}`,
    "Не удалось получить данные по ОПиУ.",
  );

export const fetchProfitAndLossAccrual = async (
  dateFrom: string,
  dateTo: string,
) =>
  fetchProfitAndLoss(
    `/api/journalPnL/GetAccuralMethodByDate?dateFrom=${dateFrom}&dateTo=${dateTo}`,
    "Не удалось получить данные по ОПиУ (метод начисления).",
  );
