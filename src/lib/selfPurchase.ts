import {
  createBrandedWorkbookFromJson,
  writeBrandedWorkbook,
} from "@/lib/excelBranding";
import type { SelfPurchase } from "@/types/selfPurchase";

type ApiErrorPayload = {
  error?: string;
  message?: string;
  title?: string;
  details?: unknown;
  [key: string]: unknown;
};

const DISPLAY_DATE_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const NUMBER_FORMATTER = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 2,
});

const FIXED_TWO_NUMBER_FORMATTER = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const SELF_PURCHASE_EXPORT_FILE_NAME = "self_buyouts.xlsx";
const SELF_PURCHASE_EXPORT_HEADERS = [
  "srId",
  "articleWb",
  "sellersArticle",
  "category",
  "size",
  "priceWithSPP",
  "toTransfer",
  "costPrice",
] as const;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeString(value: unknown) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return null;
}

function normalizeNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim().replace(",", ".");

    if (!trimmed) {
      return null;
    }

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function normalizeTextOrNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  return normalizeString(value);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }

  if (!isObject(payload)) {
    return fallback;
  }

  const candidate = payload as ApiErrorPayload;

  if (typeof candidate.message === "string" && candidate.message.trim()) {
    return candidate.message.trim();
  }

  if (typeof candidate.error === "string" && candidate.error.trim()) {
    return candidate.error.trim();
  }

  if (typeof candidate.title === "string" && candidate.title.trim()) {
    return candidate.title.trim();
  }

  return fallback;
}

async function readResponsePayload(response: Response) {
  const rawText = (await response.text()).trim();

  if (!rawText) {
    return null;
  }

  try {
    return JSON.parse(rawText) as unknown;
  } catch {
    return rawText;
  }
}

function unwrapNestedJsonPayload(payload: unknown): unknown {
  let currentPayload = payload;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (typeof currentPayload !== "string") {
      return currentPayload;
    }

    const trimmedPayload = currentPayload.trim();

    if (!trimmedPayload) {
      return trimmedPayload;
    }

    const looksLikeJson =
      trimmedPayload.startsWith("[") ||
      trimmedPayload.startsWith("{") ||
      trimmedPayload === "null" ||
      trimmedPayload === "true" ||
      trimmedPayload === "false" ||
      /^-?\d+(\.\d+)?$/.test(trimmedPayload);

    if (!looksLikeJson) {
      return currentPayload;
    }

    try {
      currentPayload = JSON.parse(trimmedPayload) as unknown;
    } catch {
      return currentPayload;
    }
  }

  return currentPayload;
}

async function parseJsonResponse<T>(
  response: Response,
  fallbackMessage: string,
): Promise<T> {
  const payload = unwrapNestedJsonPayload(await readResponsePayload(response));

  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, fallbackMessage));
  }

  return payload as T;
}

export function mapSelfPurchaseItem(item: unknown): SelfPurchase {
  const source = (isObject(item) ? item : {}) as Record<string, unknown>;

  return {
    guid:
      normalizeString(source.guid) ??
      normalizeString(source.srId) ??
      crypto.randomUUID(),
    srId: normalizeString(source.srId),
    category: normalizeString(source.category),
    articleWb: normalizeTextOrNumber(source.articleWb),
    sellersArticle: normalizeString(source.sellersArticle),
    size: normalizeString(source.size),
    barcode: normalizeString(source.barcode),
    saleDt: normalizeString(source.saleDt),
    reportDate: normalizeString(source.reportDate),
    logisticWb: normalizeNumber(source.logisticWb),
    priceBeforeSPP: normalizeNumber(source.priceBeforeSPP),
    priceWithSPP: normalizeNumber(source.priceWithSPP),
    toTransfer: normalizeNumber(source.toTransfer),
    acquiring: normalizeNumber(source.acquiring),
    costPrice: normalizeNumber(source.costPrice),
    commissionWb: normalizeNumber(source.commissionWb),
  };
}

export function formatSelfPurchaseDate(value: unknown) {
  if (value == null) {
    return "—";
  }

  if (typeof value === "string") {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
      return "—";
    }

    if (DATE_ONLY_PATTERN.test(trimmedValue)) {
      const [year, month, day] = trimmedValue.split("-").map(Number);
      return DISPLAY_DATE_FORMATTER.format(new Date(year, month - 1, day));
    }

    const parsedDate = new Date(trimmedValue);

    if (!Number.isNaN(parsedDate.getTime())) {
      return DISPLAY_DATE_FORMATTER.format(parsedDate);
    }

    return trimmedValue;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    const parsedDate = new Date(value);

    if (!Number.isNaN(parsedDate.getTime())) {
      return DISPLAY_DATE_FORMATTER.format(parsedDate);
    }
  }

  return String(value);
}

export function formatSelfPurchaseNumber(
  value: unknown,
  options?: { fixedTwo?: boolean },
) {
  const normalizedValue = normalizeNumber(value);

  if (normalizedValue === null) {
    return "—";
  }

  return options?.fixedTwo
    ? FIXED_TWO_NUMBER_FORMATTER.format(normalizedValue)
    : NUMBER_FORMATTER.format(normalizedValue);
}

export async function fetchAllSelfPurchases() {
  const response = await fetch("/api/SelfPurchase/GetAll", {
    method: "GET",
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  });

  const payload = await parseJsonResponse<unknown[]>(
    response,
    "Не удалось загрузить список самовыкупов.",
  );

  return Array.isArray(payload) ? payload.map(mapSelfPurchaseItem) : [];
}

export async function fetchSelfPurchaseBySrId(srId: string) {
  const response = await fetch(
    `/api/SelfPurchase/GetSrId?srId=${encodeURIComponent(srId)}`,
    {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    },
  );

  if (response.status === 404) {
    return null;
  }

  const payload = await parseJsonResponse<unknown>(
    response,
    "Не удалось найти запись по указанному ID заказа.",
  );

  if (Array.isArray(payload)) {
    return payload.length > 0 ? mapSelfPurchaseItem(payload[0]) : null;
  }

  if (payload == null) {
    return null;
  }

  return mapSelfPurchaseItem(payload);
}

export async function deleteSelfPurchase(srId: string) {
  const response = await fetch("/api/SelfPurchase/Delete", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify([srId]),
  });

  if (response.status === 204) {
    return;
  }

  await parseJsonResponse(response, "Не удалось удалить запись о самовыкупе.");
}

export async function importSelfPurchaseExcel(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/SelfPurchase/ImportExcel", {
    method: "POST",
    body: formData,
  });

  await parseJsonResponse(
    response,
    "Не удалось загрузить Excel с самовыкупами.",
  );
}

export async function exportSelfPurchasesToExcel(rows: SelfPurchase[]) {
  const exportRows = rows.map((row) => ({
    srId: row.srId ?? "",
    articleWb: row.articleWb ?? "",
    sellersArticle: row.sellersArticle ?? "",
    category: row.category ?? "",
    size: row.size ?? "",
    priceWithSPP: row.priceWithSPP ?? "",
    toTransfer: row.toTransfer ?? "",
    costPrice: row.costPrice ?? "",
  }));

  const workbook = createBrandedWorkbookFromJson(exportRows, "SelfBuyouts", {
    headers: [...SELF_PURCHASE_EXPORT_HEADERS],
    columnWidths: [
      { wch: 24 },
      { wch: 16 },
      { wch: 20 },
      { wch: 18 },
      { wch: 12 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
    ],
    props: {
      Title: "Самовыкупы",
      Subject: "Выгрузка самовыкупов",
    },
  });

  await writeBrandedWorkbook(workbook, SELF_PURCHASE_EXPORT_FILE_NAME);
}
