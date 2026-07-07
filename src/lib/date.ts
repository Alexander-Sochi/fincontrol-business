import { format, isValid } from "date-fns";
import { ru } from "date-fns/locale";

export const DISPLAY_DATE_FORMAT = "dd.MM.yyyy";
export const API_DATE_FORMAT = "yyyy-MM-dd";

export function formatDisplayDate(value: Date) {
  return format(value, DISPLAY_DATE_FORMAT, { locale: ru });
}

export function formatApiDate(value: Date) {
  return format(value, API_DATE_FORMAT);
}

/** Parse a backend/input date without converting it through UTC. */
export function parseApiDate(value?: string | null): Date | null {
  if (!value) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

  return isValid(date) &&
    date.getFullYear() === Number(match[1]) &&
    date.getMonth() === Number(match[2]) - 1 &&
    date.getDate() === Number(match[3])
    ? date
    : null;
}
