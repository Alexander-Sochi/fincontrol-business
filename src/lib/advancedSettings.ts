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

export function normalizeAdvancedSettings(
  payload: unknown,
): AdvancedSettingsState | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const candidate = payload as Record<string, unknown>;

  return {
    reportStartDate: readString(candidate.reportStartDate),
    timeZone: readString(candidate.timeZone),
  };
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
