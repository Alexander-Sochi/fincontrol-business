import { formatApiDate, parseApiDate } from "@/lib/date";

type ProductionCalendarMarker = "holiday" | "transferred" | "shortened";

type ProductionCalendarMonth = {
  month: number;
  days: string;
};

type ProductionCalendarTransition = {
  from: string;
  to: string;
};

type ProductionCalendarYear = {
  year: number;
  months: ProductionCalendarMonth[];
  transitions: ProductionCalendarTransition[];
};

export type RussianDayKind =
  | "workday"
  | "saturday"
  | "sunday"
  | "official-holiday"
  | "transferred-holiday";

export type RussianCalendarDayInfo = {
  dateISO: string;
  kind: RussianDayKind;
  isWeekend: boolean;
  isSaturday: boolean;
  isSunday: boolean;
  isOfficialHoliday: boolean;
  isTransferredHoliday: boolean;
  isPublicHoliday: boolean;
  isNonWorkingDay: boolean;
  isShortenedWorkday: boolean;
  holidayName?: string;
  transferFrom?: string;
  tooltip?: string;
};

const OFFICIAL_HOLIDAYS_BY_MONTH_DAY: Record<string, string> = {
  "01-01": "Новый год",
  "01-02": "Новогодние каникулы",
  "01-03": "Новогодние каникулы",
  "01-04": "Новогодние каникулы",
  "01-05": "Новогодние каникулы",
  "01-06": "Новогодние каникулы",
  "01-07": "Рождество Христово",
  "01-08": "Новогодние каникулы",
  "02-23": "День защитника Отечества",
  "03-08": "Международный женский день",
  "05-01": "Праздник Весны и Труда",
  "05-09": "День Победы",
  "06-12": "День России",
  "11-04": "День народного единства",
};

// Data follows the XMLCalendar production calendar JSON shape.
// "*" marks shortened workdays, "+" marks transferred non-working days.
const RUSSIAN_PRODUCTION_CALENDARS: Record<number, ProductionCalendarYear> = {
  2024: {
    year: 2024,
    months: [
      { month: 1, days: "1,2,3,4,5,6,7,8,13,14,20,21,27,28" },
      { month: 2, days: "3,4,10,11,17,18,22*,23,24,25" },
      { month: 3, days: "2,3,7*,8,9,10,16,17,23,24,30,31" },
      { month: 4, days: "6,7,13,14,20,21,28,29+,30+" },
      { month: 5, days: "1,4,5,8*,9,10+,11,12,18,19,25,26" },
      { month: 6, days: "1,2,8,9,11*,12,15,16,22,23,29,30" },
      { month: 7, days: "6,7,13,14,20,21,27,28" },
      { month: 8, days: "3,4,10,11,17,18,24,25,31" },
      { month: 9, days: "1,7,8,14,15,21,22,28,29" },
      { month: 10, days: "5,6,12,13,19,20,26,27" },
      { month: 11, days: "2*,3,4,9,10,16,17,23,24,30" },
      { month: 12, days: "1,7,8,14,15,21,22,29,30+,31+" },
    ],
    transitions: [
      { from: "04.27", to: "04.29" },
      { from: "11.02", to: "04.30" },
      { from: "01.06", to: "05.10" },
      { from: "12.28", to: "12.30" },
      { from: "01.07", to: "12.31" },
    ],
  },
  2025: {
    year: 2025,
    months: [
      { month: 1, days: "1,2,3,4,5,6,7,8,11,12,18,19,25,26" },
      { month: 2, days: "1,2,8,9,15,16,22,23" },
      { month: 3, days: "1,2,7*,8,9,15,16,22,23,29,30" },
      { month: 4, days: "5,6,12,13,19,20,26,27,30*" },
      { month: 5, days: "1,2+,3,4,8+,9,10,11,17,18,24,25,31" },
      { month: 6, days: "1,7,8,11*,12,13+,14,15,21,22,28,29" },
      { month: 7, days: "5,6,12,13,19,20,26,27" },
      { month: 8, days: "2,3,9,10,16,17,23,24,30,31" },
      { month: 9, days: "6,7,13,14,20,21,27,28" },
      { month: 10, days: "4,5,11,12,18,19,25,26" },
      { month: 11, days: "1*,2,3+,4,8,9,15,16,22,23,29,30" },
      { month: 12, days: "6,7,13,14,20,21,27,28,31+" },
    ],
    transitions: [
      { from: "01.04", to: "05.02" },
      { from: "02.23", to: "05.08" },
      { from: "03.08", to: "06.13" },
      { from: "11.01", to: "11.03" },
      { from: "01.05", to: "12.31" },
    ],
  },
  2026: {
    year: 2026,
    months: [
      { month: 1, days: "1,2,3,4,5,6,7,8,9+,10,11,17,18,24,25,31" },
      { month: 2, days: "1,7,8,14,15,21,22,23,28" },
      { month: 3, days: "1,7,8,9+,14,15,21,22,28,29" },
      { month: 4, days: "4,5,11,12,18,19,25,26,30*" },
      { month: 5, days: "1,2,3,8*,9,10,11+,16,17,23,24,30,31" },
      { month: 6, days: "6,7,11*,12,13,14,20,21,27,28" },
      { month: 7, days: "4,5,11,12,18,19,25,26" },
      { month: 8, days: "1,2,8,9,15,16,22,23,29,30" },
      { month: 9, days: "5,6,12,13,19,20,26,27" },
      { month: 10, days: "3,4,10,11,17,18,24,25,31" },
      { month: 11, days: "1,3*,4,7,8,14,15,21,22,28,29" },
      { month: 12, days: "5,6,12,13,19,20,26,27,31+" },
    ],
    transitions: [
      { from: "01.03", to: "01.09" },
      { from: "03.08", to: "03.09" },
      { from: "05.09", to: "05.11" },
      { from: "01.04", to: "12.31" },
    ],
  },
};

const productionCalendarCache = new Map<
  number,
  {
    markersByDate: Map<string, ProductionCalendarMarker>;
    transferFromByDate: Map<string, string>;
  }
>();

export function getRussianCalendarDayInfo(
  value: Date | string,
): RussianCalendarDayInfo {
  const date = resolveDate(value);
  const dateISO = formatApiDate(date);
  const monthDay = dateISO.slice(5);
  const officialHolidayName = OFFICIAL_HOLIDAYS_BY_MONTH_DAY[monthDay];
  const dayOfWeek = date.getDay();
  const isSaturday = dayOfWeek === 6;
  const isSunday = dayOfWeek === 0;
  const isWeekend = isSaturday || isSunday;

  const yearCalendar = getProductionCalendarData(date.getFullYear());
  const productionMarker = yearCalendar?.markersByDate.get(dateISO);
  const transferFrom = yearCalendar?.transferFromByDate.get(dateISO);

  const isShortenedWorkday = productionMarker === "shortened";
  const isTransferredHoliday =
    productionMarker === "transferred" ||
    Boolean(transferFrom) ||
    (productionMarker === "holiday" && !officialHolidayName && !isWeekend);
  const isOfficialHoliday = Boolean(officialHolidayName);
  const isPublicHoliday = isOfficialHoliday || isTransferredHoliday;
  const isNonWorkingDay =
    productionMarker === "holiday" ||
    productionMarker === "transferred" ||
    isPublicHoliday ||
    isWeekend;

  return {
    dateISO,
    kind: getDayKind({
      isOfficialHoliday,
      isTransferredHoliday,
      isSaturday,
      isSunday,
    }),
    isWeekend,
    isSaturday,
    isSunday,
    isOfficialHoliday,
    isTransferredHoliday,
    isPublicHoliday,
    isNonWorkingDay,
    isShortenedWorkday,
    holidayName: officialHolidayName || getTransferredHolidayName(transferFrom),
    transferFrom,
    tooltip: getDayTooltip({
      officialHolidayName,
      transferFrom,
      isTransferredHoliday,
      isShortenedWorkday,
    }),
  };
}

function getProductionCalendarData(year: number) {
  const cached = productionCalendarCache.get(year);
  if (cached) return cached;

  const source = RUSSIAN_PRODUCTION_CALENDARS[year];
  if (!source) return null;

  const markersByDate = new Map<string, ProductionCalendarMarker>();

  for (const month of source.months) {
    for (const token of month.days.split(",")) {
      const match = /^(\d{1,2})([+*]?)$/.exec(token.trim());
      if (!match) continue;

      const day = Number(match[1]);
      const suffix = match[2];
      const dateISO = buildDateISO(source.year, month.month, day);

      markersByDate.set(
        dateISO,
        suffix === "*"
          ? "shortened"
          : suffix === "+"
            ? "transferred"
            : "holiday",
      );
    }
  }

  const transferFromByDate = new Map(
    source.transitions.map((transition) => [
      buildDateISO(source.year, transition.to),
      buildDateISO(source.year, transition.from),
    ]),
  );

  const parsed = { markersByDate, transferFromByDate };
  productionCalendarCache.set(year, parsed);

  return parsed;
}

function getDayKind({
  isOfficialHoliday,
  isTransferredHoliday,
  isSaturday,
  isSunday,
}: {
  isOfficialHoliday: boolean;
  isTransferredHoliday: boolean;
  isSaturday: boolean;
  isSunday: boolean;
}): RussianDayKind {
  if (isOfficialHoliday) return "official-holiday";
  if (isTransferredHoliday) return "transferred-holiday";
  if (isSunday) return "sunday";
  if (isSaturday) return "saturday";

  return "workday";
}

function getDayTooltip({
  officialHolidayName,
  transferFrom,
  isTransferredHoliday,
  isShortenedWorkday,
}: {
  officialHolidayName?: string;
  transferFrom?: string;
  isTransferredHoliday: boolean;
  isShortenedWorkday: boolean;
}) {
  if (officialHolidayName) return officialHolidayName;
  if (isTransferredHoliday) return getTransferredHolidayName(transferFrom);
  if (isShortenedWorkday) return "Сокращённый рабочий день";

  return undefined;
}

function getTransferredHolidayName(transferFrom?: string) {
  return transferFrom
    ? `Перенесённый выходной с ${formatMonthDay(transferFrom)}`
    : "Перенесённый выходной";
}

function resolveDate(value: Date | string) {
  if (value instanceof Date) return value;

  const parsed = parseApiDate(value);
  if (!parsed) {
    throw new Error(`Invalid calendar date: ${value}`);
  }

  return parsed;
}

function buildDateISO(year: number, monthDay: string): string;
function buildDateISO(year: number, month: number, day: number): string;
function buildDateISO(
  year: number,
  monthOrMonthDay: number | string,
  day?: number,
) {
  if (typeof monthOrMonthDay === "string") {
    const [month, parsedDay] = monthOrMonthDay.split(".").map(Number);
    return buildDateISO(year, month, parsedDay);
  }

  return `${year}-${pad2(monthOrMonthDay)}-${pad2(day ?? 1)}`;
}

function formatMonthDay(dateISO: string) {
  return `${dateISO.slice(8, 10)}.${dateISO.slice(5, 7)}`;
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}
