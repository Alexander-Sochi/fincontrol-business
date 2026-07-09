import type { ABCChatContextRequest, PreparedAiContext } from "@/lib/ai/types";
import { normalizeOzonABCReportResult } from "@/lib/abc";
import { getABCReportTypeLabel } from "@/lib/abcReportConfig";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
import type {
  ABCBackendGeneralTotals,
  ABCGeneralTotals,
  ABCReportResult,
  Abc,
} from "@/types/types";

type RawABCTotals = Partial<ABCGeneralTotals & ABCBackendGeneralTotals>;

const PERIOD_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(",", ".").trim());

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 0;
}

function roundMetric(value: number) {
  return Number(value.toFixed(2));
}

function formatPeriodLabel(dateFrom: string, dateTo: string) {
  const start = new Date(`${dateFrom}T00:00:00`);
  const end = new Date(`${dateTo}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${dateFrom} - ${dateTo}`;
  }

  return PERIOD_FORMATTER.formatRange(start, end);
}

function getTotalValue(
  totals: RawABCTotals | null,
  legacyKey: keyof ABCGeneralTotals,
  backendKey: keyof ABCBackendGeneralTotals,
) {
  if (!totals) {
    return 0;
  }

  return toNumber(totals[legacyKey] ?? totals[backendKey]);
}

function normalizeABCReportResult(payload: unknown): ABCReportResult {
  if (!isRecord(payload)) {
    return {
      Items: [],
      Totals: null,
    };
  }

  const items = Array.isArray(payload.Items)
    ? (payload.Items as Abc[])
    : Array.isArray(payload.items)
      ? (payload.items as Abc[])
      : [];

  const rawTotals = payload.Totals ?? payload.totals;

  return {
    Items: items,
    Totals: isRecord(rawTotals)
      ? {
          GeneralRetailPrice: getTotalValue(
            rawTotals,
            "GeneralRetailPrice",
            "generalRetailPrice",
          ),
          GeneralRetailAmount: getTotalValue(
            rawTotals,
            "GeneralRetailAmount",
            "generalRetailAmount",
          ),
          GeneralSuccessfulSales: getTotalValue(
            rawTotals,
            "GeneralSuccessfulSales",
            "generalSuccessfulSales",
          ),
          GeneralLogistic: getTotalValue(
            rawTotals,
            "GeneralLogistic",
            "generalLogistic",
          ),
          GeneralCommissionPercent: getTotalValue(
            rawTotals,
            "GeneralCommissionPercent",
            "generalCommissionPercent",
          ),
          GeneralAcquiring: getTotalValue(
            rawTotals,
            "GeneralAcquiring",
            "generalAcquiring",
          ),
          GeneralPaidStorage: getTotalValue(
            rawTotals,
            "GeneralPaidStorage",
            "generalPaidStorage",
          ),
          GeneralMarginBeforeAdvertising: getTotalValue(
            rawTotals,
            "GeneralMarginBeforeAdvertising",
            "generalMarginBeforeAdvertising",
          ),
        }
      : null,
  };
}

function sumBy(items: Abc[], selector: (item: Abc) => unknown) {
  return items.reduce((sum, item) => sum + toNumber(selector(item)), 0);
}

function getItemRevenue(item: Abc) {
  return toNumber(
    item.retailPriceSum ?? item.revenueSales ?? item.retailAmount,
  );
}

function getCombinedRating(item: Abc) {
  const rating = [
    item.categoryRevenue,
    item.categoryMargin,
    item.categoryFinalMargin,
  ]
    .filter(Boolean)
    .join("");

  return rating || "нет рейтинга";
}

function getItemLabel(item: Abc, context: ABCChatContextRequest) {
  if (context.reportType === "ProductType") {
    return item.productType ?? item.brandName ?? item.barcode;
  }

  if (context.reportType === "Article") {
    return item.wbArticle ?? item.sellersArticle ?? item.barcode;
  }

  return item.barcode ?? item.wbArticle ?? item.sellersArticle ?? "Позиция";
}

function mapItem(item: Abc, context: ABCChatContextRequest) {
  return {
    label: getItemLabel(item, context),
    barcode: item.barcode,
    wbArticle: item.wbArticle,
    brandName: item.brandName,
    productType: item.productType,
    rating: getCombinedRating(item),
    revenue: roundMetric(getItemRevenue(item)),
    successfulSales: toNumber(item.successfulSales),
    marginBeforeAdvertising: roundMetric(
      toNumber(item.marginBeforeAdvertising),
    ),
    finalMargin: roundMetric(toNumber(item.finalMargin)),
    marginalityFinalMargin: roundMetric(toNumber(item.marginalityFinalMargin)),
    logistics: roundMetric(toNumber(item.logistics)),
    advertising: roundMetric(
      toNumber(item.externalAdvertising) + toNumber(item.internalAdvertising),
    ),
  };
}

function getTopItems(
  items: Abc[],
  context: ABCChatContextRequest,
  selector: (item: Abc) => unknown,
  direction: "asc" | "desc" = "desc",
) {
  return [...items]
    .filter((item) => toNumber(selector(item)) !== 0)
    .sort((left, right) => {
      const diff = toNumber(selector(right)) - toNumber(selector(left));
      return direction === "desc" ? diff : -diff;
    })
    .slice(0, 8)
    .map((item) => mapItem(item, context));
}

function getRatingDistribution(items: Abc[]) {
  const distribution = new Map<string, number>();

  items.forEach((item) => {
    const rating = getCombinedRating(item);
    distribution.set(rating, (distribution.get(rating) ?? 0) + 1);
  });

  return [...distribution.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 12)
    .map(([rating, count]) => ({ rating, count }));
}

function buildSignals({
  items,
  totalRevenue,
  totalMarginBeforeAdvertising,
  totalFinalMargin,
  topRevenueItems,
  lowMarginItems,
}: {
  items: Abc[];
  totalRevenue: number;
  totalMarginBeforeAdvertising: number;
  totalFinalMargin: number;
  topRevenueItems: ReturnType<typeof mapItem>[];
  lowMarginItems: ReturnType<typeof mapItem>[];
}) {
  const signals: string[] = [];
  const negativeFinalMarginCount = items.filter(
    (item) => toNumber(item.finalMargin) < 0,
  ).length;
  const topRevenueItem = topRevenueItems[0];
  const weakestItem = lowMarginItems[0];

  if (!items.length) {
    return [
      "В выбранном ABC-срезе нет товарных строк, поэтому выводы ограничены.",
    ];
  }

  if (topRevenueItem) {
    signals.push(
      `Крупнейшая позиция по выручке: ${topRevenueItem.label}, рейтинг ${topRevenueItem.rating}.`,
    );
  }

  if (negativeFinalMarginCount > 0) {
    signals.push(
      `У ${negativeFinalMarginCount} позиций итоговая маржа отрицательная, их стоит проверить первыми.`,
    );
  }

  if (weakestItem && weakestItem.finalMargin < 0) {
    signals.push(
      `Самая слабая позиция по итоговой марже: ${weakestItem.label} (${weakestItem.finalMargin}).`,
    );
  }

  if (totalRevenue > 0) {
    const marginBeforeAdvertisingPercent =
      (totalMarginBeforeAdvertising / totalRevenue) * 100;
    signals.push(
      `Маржа до рекламы составляет ${roundMetric(marginBeforeAdvertisingPercent)}% от выручки выбранного среза.`,
    );
  }

  if (totalFinalMargin < totalMarginBeforeAdvertising) {
    signals.push(
      "Итоговая маржа ниже маржи до рекламы, значит после рекламы, налогов и дополнительных удержаний часть результата съедается.",
    );
  }

  return signals.slice(0, 5);
}

async function fetchABCData({
  token,
  context,
}: {
  token: string;
  context: ABCChatContextRequest;
}) {
  const isOzon = context.source === "ozon";
  const backendUrl = new URL(
    isOzon ? "/finapi/AbcOzon/GetDate" : `/finapi/ABC/${context.reportType}`,
    getReportBackendBaseUrl(),
  );

  backendUrl.searchParams.set("dateFrom", context.dateFrom);
  backendUrl.searchParams.set("dateTo", context.dateTo);

  if (!isOzon) {
    backendUrl.searchParams.set("tax", context.tax || "0");
    backendUrl.searchParams.set("kpiManager", context.kpiManager || "0");
    backendUrl.searchParams.set("view", context.isUnit ? "Unit" : "Default");
  }

  const response = await fetch(backendUrl, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      dateFrom: context.dateFrom,
      dateTo: context.dateTo,
      accept: "*/*",
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Не удалось загрузить данные ABC (${response.status}). ${errorText}`.trim(),
    );
  }

  const payload = await response.json();
  return isOzon
    ? normalizeOzonABCReportResult(payload)
    : normalizeABCReportResult(payload);
}

export async function buildABCContext({
  token,
  context,
}: {
  token: string;
  context: ABCChatContextRequest;
}): Promise<PreparedAiContext> {
  const payload = await fetchABCData({ token, context });
  const items = payload.Items ?? [];
  const totals = payload.Totals;
  const periodLabel = formatPeriodLabel(context.dateFrom, context.dateTo);
  const reportTypeLabel = getABCReportTypeLabel(context.reportType);
  const modeLabel = context.isUnit ? "Поштучный режим" : "Сводный режим";
  const sourceLabel = context.source === "ozon" ? "Ozon" : "Wildberries";

  const totalRevenue =
    totals?.GeneralRetailPrice || sumBy(items, (item) => getItemRevenue(item));
  const totalRetailAmount =
    totals?.GeneralRetailAmount || sumBy(items, (item) => item.retailAmount);
  const totalSuccessfulSales =
    totals?.GeneralSuccessfulSales ||
    sumBy(items, (item) => item.successfulSales);
  const totalLogistics =
    totals?.GeneralLogistic || sumBy(items, (item) => item.logistics);
  const totalAcquiring =
    totals?.GeneralAcquiring || sumBy(items, (item) => item.acquiringFee);
  const totalPaidStorage =
    totals?.GeneralPaidStorage || sumBy(items, (item) => item.paidStorage);
  const totalMarginBeforeAdvertising =
    totals?.GeneralMarginBeforeAdvertising ||
    sumBy(items, (item) => item.marginBeforeAdvertising);
  const totalFinalMargin = sumBy(items, (item) => item.finalMargin);
  const totalAdvertising = sumBy(
    items,
    (item) =>
      toNumber(item.externalAdvertising) + toNumber(item.internalAdvertising),
  );
  const totalDirectCosts = sumBy(items, (item) => item.directCosts);
  const topRevenueItems = getTopItems(items, context, (item) =>
    getItemRevenue(item),
  );
  const topMarginItems = getTopItems(
    items,
    context,
    (item) => item.marginBeforeAdvertising,
  );
  const topFinalMarginItems = getTopItems(
    items,
    context,
    (item) => item.finalMargin,
  );
  const lowFinalMarginItems = getTopItems(
    items,
    context,
    (item) => item.finalMargin,
    "asc",
  );

  return {
    type: "abc",
    title: "ABC-отчет",
    periodLabel: `${sourceLabel}, ${reportTypeLabel}, ${modeLabel}, ${periodLabel}`,
    data: {
      report: "ABC-анализ ассортимента",
      source: sourceLabel,
      reportType: reportTypeLabel,
      mode: modeLabel,
      filters: {
        tax: context.tax,
        kpiManager: context.kpiManager,
      },
      period: {
        dateFrom: context.dateFrom,
        dateTo: context.dateTo,
        label: periodLabel,
      },
      summary: {
        itemsCount: items.length,
        totalRevenue: roundMetric(totalRevenue),
        totalRetailAmount: roundMetric(totalRetailAmount),
        totalSuccessfulSales: roundMetric(totalSuccessfulSales),
        totalLogistics: roundMetric(totalLogistics),
        totalAcquiring: roundMetric(totalAcquiring),
        totalPaidStorage: roundMetric(totalPaidStorage),
        totalDirectCosts: roundMetric(totalDirectCosts),
        totalAdvertising: roundMetric(totalAdvertising),
        totalMarginBeforeAdvertising: roundMetric(totalMarginBeforeAdvertising),
        totalFinalMargin: roundMetric(totalFinalMargin),
      },
      ratingDistribution: getRatingDistribution(items),
      topRevenueItems,
      topMarginBeforeAdvertisingItems: topMarginItems,
      topFinalMarginItems,
      lowFinalMarginItems,
      notableSignals: buildSignals({
        items,
        totalRevenue,
        totalMarginBeforeAdvertising,
        totalFinalMargin,
        topRevenueItems,
        lowMarginItems: lowFinalMarginItems,
      }),
      contextLimit:
        "В AI-контекст переданы агрегаты и топ-позиции ABC, а не вся таблица полностью.",
    },
  };
}
