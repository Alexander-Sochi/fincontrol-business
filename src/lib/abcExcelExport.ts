import * as XLSX from "xlsx-js-style";

import {
  ABC_COLUMN_LABELS,
  getABCReportTypeLabel,
} from "@/lib/abcReportConfig";
import type {
  ABCGeneralTotals,
  ABCReportType,
  Abc,
  FiltersABC,
} from "@/types/types";

type CellStyle = XLSX.CellStyle;
type Worksheet = XLSX.WorkSheet;
type CellObject = XLSX.CellObject;

type ExportABCReportParams = {
  items: Abc[];
  totals: ABCGeneralTotals;
  filters: FiltersABC;
  columnVisibility: Record<string, boolean>;
  dateFrom: Date | null;
  dateTo: Date | null;
  periodLabel: string;
  reportTypeLabel: string;
  modeLabel: string;
};

type ExportColumn = {
  key: string;
  label: string;
};

const TEXT_COLUMNS = new Set([
  "combinedABC",
  "barcode",
  "wbArticle",
  "brandName",
  "productType",
  "sellersArticle",
  "size",
  "categoryRevenue",
  "categoryMargin",
  "categoryFinalMargin",
]);

const COUNT_COLUMNS = new Set(["successfulSales", "numberSalesWithReturns"]);

const PERCENT_COLUMNS = new Set([
  "percentageTotalRevenue",
  "commissionWbPercent",
  "percentageBankCommissionAmount",
  "acquiringShareRevenue",
  "logisticsShareRevenue",
  "paidStorageShareRevenue",
  "paidAcceptancesShareRevenue",
  "costPriceShareRevenue",
  "marginality",
  "marginPercentage",
  "drrRetail",
  "drrClient",
  "marginalityAfterAdvertising",
  "marginalityAfterTaxes",
  "marginalityFinalNds",
  "marginalityFinaWithoutlNds",
  "marginalityFinalMargin",
  "shareRetailAmount",
  "shareSalesSuccessfulSales",
  "markupTopCheck",
  "marginPercentageAfterAdvertising",
  "marginPercentageAdvertising",
  "advertisingPercentage",
  "accumulatedInterestAfterAd",
]);

const ABC_RATING_ORDER = [
  "AAA",
  "AAB",
  "AAC",
  "ABA",
  "ACA",
  "ABB",
  "ABC",
  "ACB",
  "ACC",
  "BAA",
  "BAB",
  "BAC",
  "BBA",
  "BBB",
  "BBC",
  "BCA",
  "BCB",
  "BCC",
  "CAA",
  "CAB",
  "CAC",
  "CBA",
  "CBB",
  "CBC",
  "CCA",
  "CCB",
  "CCC",
] as const;

const MONEY_FORMAT = '#,##0.00" ₽";[Red]-#,##0.00" ₽";0" ₽"';
const INTEGER_FORMAT = "#,##0";
const PERCENT_FORMAT = '#,##0.00" %"';

const TITLE_ROW = 0;
const SUBTITLE_ROW = 1;
const METRIC_LABEL_ROW = 3;
const METRIC_VALUE_ROW = 4;
const META_ROW = 5;
const HEADER_ROW = 7;

const createBorder = (rgb = "D8E1EF"): NonNullable<CellStyle["border"]> => ({
  top: { style: "thin", color: { rgb } },
  bottom: { style: "thin", color: { rgb } },
  left: { style: "thin", color: { rgb } },
  right: { style: "thin", color: { rgb } },
});

const BASE_BORDER = createBorder();

const titleStyle: CellStyle = {
  font: { bold: true, color: { rgb: "FFFFFF" }, name: "Arial", sz: 18 },
  fill: { fgColor: { rgb: "0F172A" }, patternType: "solid" },
  alignment: { horizontal: "left", vertical: "center", wrapText: true },
  border: createBorder("0F172A"),
};

const subtitleStyle: CellStyle = {
  font: { color: { rgb: "DBEAFE" }, name: "Arial", sz: 11 },
  fill: { fgColor: { rgb: "1E3A8A" }, patternType: "solid" },
  alignment: { horizontal: "left", vertical: "center", wrapText: true },
  border: createBorder("1E3A8A"),
};

const metricLabelStyle: CellStyle = {
  font: { bold: true, color: { rgb: "475569" }, name: "Arial", sz: 10 },
  fill: { fgColor: { rgb: "E0F2FE" }, patternType: "solid" },
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
  border: BASE_BORDER,
};

const metricValueStyle: CellStyle = {
  font: { bold: true, color: { rgb: "0F172A" }, name: "Arial", sz: 12 },
  fill: { fgColor: { rgb: "F8FAFC" }, patternType: "solid" },
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
  border: BASE_BORDER,
};

const metaLabelStyle: CellStyle = {
  font: { bold: true, color: { rgb: "475569" }, name: "Arial", sz: 10 },
  fill: { fgColor: { rgb: "F1F5F9" }, patternType: "solid" },
  alignment: { horizontal: "left", vertical: "center", wrapText: true },
  border: BASE_BORDER,
};

const metaValueStyle: CellStyle = {
  font: { color: { rgb: "0F172A" }, name: "Arial", sz: 10 },
  fill: { fgColor: { rgb: "FFFFFF" }, patternType: "solid" },
  alignment: { horizontal: "left", vertical: "center", wrapText: true },
  border: BASE_BORDER,
};

const headerStyle: CellStyle = {
  font: { bold: true, color: { rgb: "FFFFFF" }, name: "Arial", sz: 10 },
  fill: { fgColor: { rgb: "1D4ED8" }, patternType: "solid" },
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
  border: createBorder("1E40AF"),
};

const signatureStyle: CellStyle = {
  font: {
    bold: true,
    color: { rgb: "1E3A8A" },
    italic: true,
    name: "Arial",
    sz: 14,
  },
  fill: { fgColor: { rgb: "EFF6FF" }, patternType: "solid" },
  alignment: { horizontal: "right", vertical: "center" },
  border: createBorder("BFDBFE"),
};

const sumBy = (
  items: Abc[],
  selector: (item: Abc) => number | null | undefined,
) => items.reduce((total, item) => total + (selector(item) ?? 0), 0);

const padRow = (values: Array<string | number>, width: number) => [
  ...values,
  ...Array(Math.max(0, width - values.length)).fill(""),
];

const formatExportDate = (date: Date) =>
  [
    date.getFullYear(),
    `${date.getMonth() + 1}`.padStart(2, "0"),
    `${date.getDate()}`.padStart(2, "0"),
  ].join("-");

const getFileName = (
  reportType: ABCReportType,
  dateFrom: Date | null,
  dateTo: Date | null,
) => {
  const period =
    dateFrom && dateTo
      ? `${formatExportDate(dateFrom)}_to_${formatExportDate(dateTo)}`
      : "last_full_month";

  return `abc-report_${reportType}_${period}.xlsx`;
};

const getVisibleColumns = (
  columnVisibility: Record<string, boolean>,
): ExportColumn[] =>
  Object.entries(ABC_COLUMN_LABELS)
    .filter(([key]) => columnVisibility[key] !== false)
    .map(([key, label]) => ({ key, label }));

const getCombinedABC = (item: Abc) =>
  `${item.categoryRevenue ?? ""}${item.categoryMargin ?? ""}${item.categoryFinalMargin ?? ""}`.trim();

const getRawValue = (item: Abc, key: string) => {
  if (key === "combinedABC") {
    return getCombinedABC(item);
  }

  return (item as unknown as Record<string, unknown>)[key];
};

const normalizeCellValue = (key: string, value: unknown) => {
  if (value == null || value === "") {
    return "";
  }

  if (TEXT_COLUMNS.has(key)) {
    return String(value);
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  return String(value);
};

const getColumnWidth = (key: string, label: string) => {
  const widths: Record<string, number> = {
    combinedABC: 16,
    barcode: 18,
    wbArticle: 16,
    brandName: 22,
    productType: 24,
    sellersArticle: 22,
    size: 12,
  };

  if (widths[key]) {
    return widths[key];
  }

  if (PERCENT_COLUMNS.has(key)) {
    return 18;
  }

  if (COUNT_COLUMNS.has(key)) {
    return 16;
  }

  return Math.min(Math.max(label.length + 4, 16), 24);
};

const getCell = (worksheet: Worksheet, row: number, column: number) => {
  const address = XLSX.utils.encode_cell({ r: row, c: column });
  const currentCell = worksheet[address] as CellObject | undefined;

  if (currentCell) {
    return currentCell;
  }

  const emptyCell: CellObject = { t: "s", v: "" };
  worksheet[address] = emptyCell;

  return emptyCell;
};

const applyStyle = (
  worksheet: Worksheet,
  row: number,
  startColumn: number,
  endColumn: number,
  style: CellStyle,
) => {
  for (let column = startColumn; column <= endColumn; column += 1) {
    getCell(worksheet, row, column).s = style;
  }
};

const getTableCellStyle = (
  key: string,
  rowIndex: number,
  value: string | number,
): CellStyle => {
  const fillColor = rowIndex % 2 === 0 ? "FFFFFF" : "F8FAFC";
  const isNumber = typeof value === "number";
  const isNegative = isNumber && value < 0;
  const baseStyle: CellStyle = {
    font: {
      color: { rgb: isNegative ? "BE123C" : "334155" },
      name: "Arial",
      sz: 10,
    },
    fill: { fgColor: { rgb: fillColor }, patternType: "solid" },
    alignment: {
      horizontal: TEXT_COLUMNS.has(key) ? "left" : "right",
      vertical: "center",
      wrapText: true,
    },
    border: BASE_BORDER,
  };

  if (key === "combinedABC") {
    const rating = String(value || "").toUpperCase();
    const firstLetter = rating[0];
    const tone =
      firstLetter === "A"
        ? { fill: "DCFCE7", font: "166534" }
        : firstLetter === "B"
          ? { fill: "FEF3C7", font: "92400E" }
          : firstLetter === "C"
            ? { fill: "FFE4E6", font: "9F1239" }
            : { fill: fillColor, font: "334155" };

    return {
      ...baseStyle,
      font: { ...baseStyle.font, bold: true, color: { rgb: tone.font } },
      fill: { fgColor: { rgb: tone.fill }, patternType: "solid" },
      alignment: { horizontal: "center", vertical: "center" },
    };
  }

  if (COUNT_COLUMNS.has(key)) {
    return { ...baseStyle, numFmt: INTEGER_FORMAT };
  }

  if (PERCENT_COLUMNS.has(key)) {
    return { ...baseStyle, numFmt: PERCENT_FORMAT };
  }

  if (isNumber && !TEXT_COLUMNS.has(key)) {
    return { ...baseStyle, numFmt: MONEY_FORMAT };
  }

  return baseStyle;
};

const sortByRating = (left: Abc, right: Abc) => {
  const leftRating = getCombinedABC(left).toUpperCase();
  const rightRating = getCombinedABC(right).toUpperCase();
  const leftIndex = (ABC_RATING_ORDER as readonly string[]).indexOf(leftRating);
  const rightIndex = (ABC_RATING_ORDER as readonly string[]).indexOf(
    rightRating,
  );

  return (
    (leftIndex === -1 ? Number.MAX_SAFE_INTEGER : leftIndex) -
    (rightIndex === -1 ? Number.MAX_SAFE_INTEGER : rightIndex)
  );
};

export function exportABCReportToExcel({
  items,
  totals,
  filters,
  columnVisibility,
  dateFrom,
  dateTo,
  periodLabel,
  reportTypeLabel,
  modeLabel,
}: ExportABCReportParams) {
  const visibleColumns = getVisibleColumns(columnVisibility);

  if (!visibleColumns.length) {
    throw new Error("Выберите хотя бы одну колонку для выгрузки.");
  }

  if (!items.length) {
    throw new Error("Нет данных для выгрузки.");
  }

  const fallbackRevenue = sumBy(
    items,
    (item) => item.retailPriceSum ?? item.revenueSales ?? item.retailAmount,
  );
  const fallbackMargin = sumBy(
    items,
    (item) => item.marginBeforeAdvertising ?? item.finalMargin,
  );
  const fallbackSales = sumBy(items, (item) => item.successfulSales);
  const revenue = totals.GeneralRetailPrice || fallbackRevenue;
  const margin = totals.GeneralMarginBeforeAdvertising || fallbackMargin;
  const sales = totals.GeneralSuccessfulSales || fallbackSales;
  const layoutWidth = Math.max(visibleColumns.length, 8);
  const sortedItems = [...items].sort(sortByRating);

  const rows = [
    padRow(["ABC-анализ ассортимента"], layoutWidth),
    padRow(
      [
        `Период: ${periodLabel}. Срез: ${reportTypeLabel}. Режим: ${modeLabel}.`,
      ],
      layoutWidth,
    ),
    padRow([], layoutWidth),
    padRow(
      [
        "Позиции в выборке",
        "",
        "Розничная выручка",
        "",
        "Маржа до рекламы",
        "",
        "Успешные продажи",
      ],
      layoutWidth,
    ),
    padRow([items.length, "", revenue, "", margin, "", sales], layoutWidth),
    padRow(
      [
        "Период",
        periodLabel,
        "Срез",
        reportTypeLabel,
        "Режим",
        modeLabel,
        "Колонки",
        visibleColumns.length,
      ],
      layoutWidth,
    ),
    padRow([], layoutWidth),
    padRow(
      visibleColumns.map((column) => column.label),
      layoutWidth,
    ),
    ...sortedItems.map((item) =>
      padRow(
        visibleColumns.map((column) =>
          normalizeCellValue(column.key, getRawValue(item, column.key)),
        ),
        layoutWidth,
      ),
    ),
    padRow([], layoutWidth),
    padRow(["Разработано платформой Финтандем"], layoutWidth),
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(rows, { sheetStubs: true });
  const lastColumn = layoutWidth - 1;
  const lastDataRow = HEADER_ROW + sortedItems.length;
  const signatureRow = lastDataRow + 2;

  worksheet["!merges"] = [
    { s: { r: TITLE_ROW, c: 0 }, e: { r: TITLE_ROW, c: lastColumn } },
    { s: { r: SUBTITLE_ROW, c: 0 }, e: { r: SUBTITLE_ROW, c: lastColumn } },
    { s: { r: signatureRow, c: 0 }, e: { r: signatureRow, c: lastColumn } },
    { s: { r: METRIC_LABEL_ROW, c: 0 }, e: { r: METRIC_LABEL_ROW, c: 1 } },
    { s: { r: METRIC_LABEL_ROW, c: 2 }, e: { r: METRIC_LABEL_ROW, c: 3 } },
    { s: { r: METRIC_LABEL_ROW, c: 4 }, e: { r: METRIC_LABEL_ROW, c: 5 } },
    { s: { r: METRIC_LABEL_ROW, c: 6 }, e: { r: METRIC_LABEL_ROW, c: 7 } },
    { s: { r: METRIC_VALUE_ROW, c: 0 }, e: { r: METRIC_VALUE_ROW, c: 1 } },
    { s: { r: METRIC_VALUE_ROW, c: 2 }, e: { r: METRIC_VALUE_ROW, c: 3 } },
    { s: { r: METRIC_VALUE_ROW, c: 4 }, e: { r: METRIC_VALUE_ROW, c: 5 } },
    { s: { r: METRIC_VALUE_ROW, c: 6 }, e: { r: METRIC_VALUE_ROW, c: 7 } },
  ];

  worksheet["!cols"] = Array.from({ length: layoutWidth }, (_, index) => {
    const column = visibleColumns[index];
    return {
      wch: column ? getColumnWidth(column.key, column.label) : 4,
    };
  });

  worksheet["!rows"] = rows.map((_, index) => {
    if (index === TITLE_ROW) return { hpt: 28 };
    if (index === SUBTITLE_ROW) return { hpt: 24 };
    if (index === METRIC_LABEL_ROW) return { hpt: 22 };
    if (index === METRIC_VALUE_ROW) return { hpt: 28 };
    if (index === HEADER_ROW) return { hpt: 36 };
    if (index === signatureRow) return { hpt: 30 };
    return { hpt: 24 };
  });

  worksheet["!autofilter"] = {
    ref: XLSX.utils.encode_range({
      s: { r: HEADER_ROW, c: 0 },
      e: { r: lastDataRow, c: visibleColumns.length - 1 },
    }),
  };

  worksheet["!margins"] = {
    left: 0.35,
    right: 0.35,
    top: 0.45,
    bottom: 0.45,
    header: 0.2,
    footer: 0.2,
  };

  worksheet["!freeze"] = { xSplit: 0, ySplit: HEADER_ROW + 1 };

  applyStyle(worksheet, TITLE_ROW, 0, lastColumn, titleStyle);
  applyStyle(worksheet, SUBTITLE_ROW, 0, lastColumn, subtitleStyle);
  applyStyle(worksheet, METRIC_LABEL_ROW, 0, 7, metricLabelStyle);
  applyStyle(worksheet, METRIC_VALUE_ROW, 0, 7, metricValueStyle);
  applyStyle(worksheet, signatureRow, 0, lastColumn, signatureStyle);

  [0, 2, 4, 6].forEach((column) => {
    getCell(worksheet, META_ROW, column).s = metaLabelStyle;
    getCell(worksheet, META_ROW, column + 1).s = metaValueStyle;
  });

  getCell(worksheet, METRIC_VALUE_ROW, 0).s = {
    ...metricValueStyle,
    numFmt: INTEGER_FORMAT,
  };
  getCell(worksheet, METRIC_VALUE_ROW, 2).s = {
    ...metricValueStyle,
    numFmt: MONEY_FORMAT,
  };
  getCell(worksheet, METRIC_VALUE_ROW, 4).s = {
    ...metricValueStyle,
    numFmt: MONEY_FORMAT,
  };
  getCell(worksheet, METRIC_VALUE_ROW, 6).s = {
    ...metricValueStyle,
    numFmt: INTEGER_FORMAT,
  };

  for (let column = 0; column < visibleColumns.length; column += 1) {
    getCell(worksheet, HEADER_ROW, column).s = headerStyle;
  }

  sortedItems.forEach((item, itemIndex) => {
    const row = HEADER_ROW + 1 + itemIndex;

    visibleColumns.forEach((column, columnIndex) => {
      const value = normalizeCellValue(
        column.key,
        getRawValue(item, column.key),
      );
      getCell(worksheet, row, columnIndex).s = getTableCellStyle(
        column.key,
        itemIndex,
        value,
      );
    });
  });

  const workbook = XLSX.utils.book_new();
  workbook.Props = {
    Title: "ABC-анализ ассортимента",
    Subject: `${getABCReportTypeLabel(filters.reportType)} за период ${periodLabel}`,
    Author: "Финтандем",
    Company: "Финтандем",
    CreatedDate: new Date(),
  };

  XLSX.utils.book_append_sheet(workbook, worksheet, "ABC отчет");
  XLSX.writeFile(workbook, getFileName(filters.reportType, dateFrom, dateTo), {
    bookType: "xlsx",
    cellStyles: true,
    compression: true,
  });
}
