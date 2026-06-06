import type {
  CostPriceItem,
  CostPriceRow,
  CostPriceUpdatePayload,
} from "@/types/costPrice";
import {
  createBrandedWorkbookFromJson,
  writeBrandedWorkbook,
} from "@/lib/excelBranding";

type ApiErrorPayload = {
  error?: string;
  message?: string;
  title?: string;
  details?: unknown;
  count?: unknown;
  [key: string]: unknown;
};

const displayDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const COST_PRICE_EXPORT_HEADERS = [
  "Дата поставки",
  "Баркод",
  "Артикул WB",
  "Бренд",
  "Артикул",
  "Размер",
  "Наименование товара",
  "Номер поставки",
  "Себестоимость",
] as const;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeString(value: unknown) {
  return typeof value === "string"
    ? value
    : value == null
      ? null
      : String(value);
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

function normalizeBoolean(value: unknown) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return value.trim().toLowerCase() === "true";
  }

  return Boolean(value);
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

  // Cost price endpoints can return JSON encoded as a string inside JSON.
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
) {
  const payload = unwrapNestedJsonPayload(await readResponsePayload(response));

  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, fallbackMessage));
  }

  return payload as T;
}

export function formatCostPriceApiDate(date: Date) {
  // Build the date from local parts to avoid UTC shifting the selected day.
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatCostPriceDisplayDate(value: string | null | undefined) {
  if (!value) {
    return "—";
  }

  if (DATE_ONLY_PATTERN.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return displayDateFormatter.format(new Date(year, month - 1, day));
  }

  const parsedDate = new Date(value);

  if (!Number.isNaN(parsedDate.getTime())) {
    return displayDateFormatter.format(parsedDate);
  }

  return value;
}

export function mapCostPriceItemToRow(item: unknown): CostPriceRow {
  const source = (isObject(item) ? item : {}) as Partial<CostPriceItem>;

  // Keep table-only fields local; the backend only receives the mapped payload.
  return {
    guid: normalizeString(source.guid) ?? crypto.randomUUID(),
    barcode: normalizeString(source.barcode),
    wbArticle: normalizeString(source.wbArticle),
    brandName: normalizeString(source.brandName),
    sellersArticle: normalizeString(source.sellersArticle),
    size: normalizeString(source.size),
    subjectName: normalizeString(source.subjectName),
    deliveryNumber:
      normalizeString(source.deliveryNumber) ??
      normalizeNumber(source.deliveryNumber),
    costPriceAmount: normalizeNumber(source.costPriceAmount),
    isDeleted: normalizeBoolean(source.isDeleted),
    reportDate: normalizeString(source.reportDate),
    realizationReportId: normalizeNumber(source.realizationReportId),
    deliveryDate: normalizeString(source.deliveryDate),
    isEditing: false,
    isSelected: false,
    status: "unchanged",
  };
}

function mapRowsPayloadToUpdatePayload(rows: CostPriceUpdatePayload[]) {
  return rows.map((row) => ({
    guid: row.guid,
    costPriceAmount: row.costPriceAmount,
    isDeleted: row.isDeleted,
  }));
}

export async function fetchCostPriceData() {
  const response = await fetch("/api/costPrice", {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  const payload = await parseJsonResponse<unknown[]>(
    response,
    "Не удалось загрузить себестоимость.",
  );

  return Array.isArray(payload) ? payload.map(mapCostPriceItemToRow) : [];
}

export async function fetchCostPriceDataByDateRange(
  dateFrom: Date,
  dateTo: Date,
) {
  const formattedDateFrom = encodeURIComponent(
    formatCostPriceApiDate(dateFrom),
  );
  const formattedDateTo = encodeURIComponent(formatCostPriceApiDate(dateTo));

  const response = await fetch(
    `/api/costPrice/GetDate/${formattedDateFrom}/${formattedDateTo}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    },
  );

  const payload = await parseJsonResponse<unknown[]>(
    response,
    "Не удалось загрузить себестоимость за выбранный период.",
  );

  return Array.isArray(payload) ? payload.map(mapCostPriceItemToRow) : [];
}

export async function updateCostPriceItems(rows: CostPriceUpdatePayload[]) {
  const response = await fetch("/api/costPrice", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(mapRowsPayloadToUpdatePayload(rows)),
  });

  await parseJsonResponse(response, "Не удалось сохранить изменения.");
}

export async function createCostPriceItems(items: CostPriceItem[]) {
  const response = await fetch("/api/costPrice", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(items),
  });

  await parseJsonResponse(response, "Не удалось создать записи.");
}

export async function deleteCostPriceItems(guids: string[]) {
  const response = await fetch("/api/costPrice", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(guids),
  });

  if (response.status === 204) {
    return;
  }

  await parseJsonResponse(response, "Не удалось удалить выбранные позиции.");
}

export async function importCostPriceExcel(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/costPrice/ImportExcel", {
    method: "POST",
    body: formData,
  });

  await parseJsonResponse(response, "Не удалось загрузить Excel.");
}

export async function fetchCostPriceNotFilledCount() {
  const response = await fetch("/api/costPrice/GetQuantitiesNotFilled", {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  const payload = await parseJsonResponse<unknown>(
    response,
    'Не удалось получить данные о незаполненных позициях в разделе "Себестоимость".',
  );

  if (typeof payload === "number" && Number.isFinite(payload)) {
    return payload;
  }

  if (typeof payload === "string") {
    const count = normalizeNumber(payload);

    if (count !== null) {
      return count;
    }
  }

  if (isObject(payload)) {
    const count = normalizeNumber(payload.count);

    if (count !== null) {
      return count;
    }
  }

  return 0;
}

export async function exportCostPriceRowsToExcel(rows: CostPriceRow[]) {
  const exportRows = rows.map((row) => ({
    "Дата поставки": formatCostPriceDisplayDate(row.deliveryDate),
    Баркод: row.barcode ?? "",
    "Артикул WB": row.wbArticle ?? "",
    Бренд: row.brandName ?? "",
    Артикул: row.sellersArticle ?? "",
    Размер: row.size ?? "",
    "Наименование товара": row.subjectName ?? "",
    "Номер поставки":
      row.deliveryNumber == null ? "" : String(row.deliveryNumber),
    Себестоимость: row.costPriceAmount ?? "",
  }));

  const workbook = createBrandedWorkbookFromJson(exportRows, "Себестоимость", {
    headers: [...COST_PRICE_EXPORT_HEADERS],
    columnWidths: [
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 12 },
      { wch: 28 },
      { wch: 18 },
      { wch: 16 },
    ],
    props: {
      Title: "Себестоимость",
      Subject: "Выгрузка себестоимости",
    },
  });

  await writeBrandedWorkbook(workbook, "cost_price_data.xlsx");
}
