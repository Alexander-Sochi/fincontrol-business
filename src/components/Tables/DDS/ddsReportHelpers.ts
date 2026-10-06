import type { DDSData } from "@/types/types";

export function getDefaultDDSYearRange(referenceDate = new Date()) {
  const currentYear = referenceDate.getFullYear();

  return {
    dateFrom: new Date(currentYear, 0, 1),
    dateTo: new Date(currentYear, 11, 31),
  };
}

function hasDDSDataEntries(value: unknown): boolean {
  if (!value) {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(hasDDSDataEntries);
  }

  if (typeof value !== "object") {
    return false;
  }

  const record = value as Record<string, unknown>;

  if (
    "unknownCount" in record &&
    record.unknownCount &&
    typeof record.unknownCount === "object" &&
    Object.values(record.unknownCount as Record<string, number>).some((count) => count > 0)
  ) {
    return true;
  }

  if (
    "income" in record &&
    record.income &&
    typeof record.income === "object" &&
    Object.keys(record.income as Record<string, unknown>).length > 0
  ) {
    return true;
  }

  if (
    "consumption" in record &&
    record.consumption &&
    typeof record.consumption === "object" &&
    Object.keys(record.consumption as Record<string, unknown>).length > 0
  ) {
    return true;
  }

  if (
    "typeOfPayment_1" in record &&
    Array.isArray(record.typeOfPayment_1) &&
    record.typeOfPayment_1.length > 0
  ) {
    return true;
  }

  if (
    "typeOfPayment_2" in record &&
    Array.isArray(record.typeOfPayment_2) &&
    record.typeOfPayment_2.length > 0
  ) {
    return true;
  }

  return Object.values(record).some(hasDDSDataEntries);
}

export function hasDDSReportData(data: DDSData | null) {
  return hasDDSDataEntries(data);
}
