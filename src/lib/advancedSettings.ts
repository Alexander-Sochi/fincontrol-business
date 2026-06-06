export const ADVANCED_SETTINGS_TIME_ZONE_STUB = "UTC";

export type AdvancedSettingsResponse = {
  reportStartDate?: string | null;
  timeZone?: string | null;
};

export type AdvancedSettingsState = {
  reportStartDate: string | null;
  timeZone: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readField(candidate: Record<string, unknown>, fieldNames: string[]) {
  const normalizedFieldNames = fieldNames.map((fieldName) => fieldName.toLowerCase());

  for (const [key, value] of Object.entries(candidate)) {
    if (normalizedFieldNames.includes(key.toLowerCase())) {
      const normalizedValue = readString(value);

      if (normalizedValue) {
        return normalizedValue;
      }
    }
  }

  return null;
}

export function normalizeAdvancedSettings(
  payload: unknown,
): AdvancedSettingsState | null {
  if (typeof payload === "string") {
    const parsedDate = readString(payload);

    return parsedDate
      ? {
          reportStartDate: parsedDate,
          timeZone: null,
        }
      : null;
  }

  const rootCandidate = readRecord(payload);

  if (!rootCandidate) {
    return null;
  }

  const candidates = [
    rootCandidate,
    readRecord(rootCandidate.data),
    readRecord(rootCandidate.result),
    readRecord(rootCandidate.payload),
    readRecord(rootCandidate.value),
  ].filter((candidate): candidate is Record<string, unknown> => candidate !== null);

  // Different backend versions wrap settings under different envelope fields.
  for (const candidate of candidates) {
    const reportStartDate = readField(candidate, [
      "reportStartDate",
      "ReportStartDate",
      "report_start_date",
    ]);
    const timeZone = readField(candidate, ["timeZone", "TimeZone", "timezone"]);

    if (reportStartDate || timeZone) {
      return {
        reportStartDate,
        timeZone,
      };
    }
  }

  return null;
}

export function toUtcStartOfDayISOString(value: Date) {
  return new Date(
    Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()),
  ).toISOString();
}

export function toPickerDate(value: string | null) {
  if (!value) {
    return null;
  }

  const dateOnlyMatch = value.match(/^(\d{4}-\d{2}-\d{2})/);
  const parsedDate = dateOnlyMatch?.[1]
    ? new Date(`${dateOnlyMatch[1]}T00:00:00`)
    : new Date(value);

  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}
