import type { TreeNode } from "primereact/treenode";
import * as XLSX from "xlsx-js-style";

import type {
  PnLReportData,
  ProfitAndLossReportMethod,
} from "@/lib/profitAndLoss";

type CellStyle = XLSX.CellStyle;
type Worksheet = XLSX.WorkSheet;
type CellObject = XLSX.CellObject;

type ReportColumn = {
  field: string;
  header: string;
  isTotal?: boolean;
};

type ExportProfitAndLossReportParams = {
  nodes: TreeNode[];
  columns: ReportColumn[];
  summary: PnLReportData;
  reportType: ProfitAndLossReportMethod;
  reportTypeLabel: string;
  periodLabel: string;
  dateFrom: Date;
  dateTo: Date;
};

type FlattenedNode = {
  node: TreeNode;
  level: number;
};

const MONEY_FORMAT = '#,##0.00" ₽";[Red]-#,##0.00" ₽";0" ₽"';
const INTEGER_FORMAT = "#,##0";
const PERCENT_FORMAT = '#,##0.0" %"';

const TITLE_ROW = 0;
const SUBTITLE_ROW = 1;
const METRIC_LABEL_ROW = 3;
const METRIC_VALUE_ROW = 4;
const META_ROW = 5;
const HEADER_ROW = 7;

const PERCENT_NODE_KEYS = new Set([
  "grossProfitMargin",
  "operatingProfitMargin",
  "netProfitMargin",
]);

const RESULT_NODE_KEYS = new Set([
  "grossProfit",
  "operatingProfit",
  "netProfit",
  "retainedEarnings",
]);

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
  reportType: ProfitAndLossReportMethod,
  dateFrom: Date,
  dateTo: Date,
) =>
  `profit-and-loss_${reportType}_${formatExportDate(dateFrom)}_to_${formatExportDate(dateTo)}.xlsx`;

const flattenNodes = (nodes: TreeNode[], level = 0): FlattenedNode[] =>
  nodes.flatMap((node) => [
    { node, level },
    ...flattenNodes(node.children ?? [], level + 1),
  ]);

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

const getNodeKey = (node: TreeNode) => String(node.key ?? node.id ?? "");

const getNodeTitle = ({ node, level }: FlattenedNode) => {
  const title = String(node.data?.expense ?? "");
  return `${"  ".repeat(level)}${title}`;
};

const getNumberValue = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
};

const getTableCellStyle = (
  row: FlattenedNode,
  columnIndex: number,
  value: string | number,
  rowIndex: number,
): CellStyle => {
  const nodeKey = getNodeKey(row.node);
  const isArticleColumn = columnIndex === 0;
  const isRootLevel = row.level === 0;
  const isResultRow = RESULT_NODE_KEYS.has(nodeKey);
  const isPercentRow = PERCENT_NODE_KEYS.has(nodeKey);
  const isNumber = typeof value === "number";
  const isNegative = isNumber && value < 0;
  const fillColor = isRootLevel
    ? "EEF2FF"
    : isResultRow
      ? "ECFDF5"
      : rowIndex % 2 === 0
        ? "FFFFFF"
        : "F8FAFC";
  const fontColor = isNegative ? "BE123C" : isResultRow ? "166534" : "334155";

  const style: CellStyle = {
    font: {
      bold: isRootLevel || isResultRow,
      color: { rgb: fontColor },
      name: "Arial",
      sz: 10,
    },
    fill: { fgColor: { rgb: fillColor }, patternType: "solid" },
    alignment: {
      horizontal: isArticleColumn ? "left" : "right",
      vertical: "center",
      wrapText: isArticleColumn,
    },
    border: BASE_BORDER,
  };

  if (isArticleColumn) {
    return style;
  }

  if (isPercentRow) {
    return { ...style, numFmt: PERCENT_FORMAT };
  }

  return { ...style, numFmt: MONEY_FORMAT };
};

export function exportProfitAndLossReportToExcel({
  nodes,
  columns,
  summary,
  reportType,
  reportTypeLabel,
  periodLabel,
  dateFrom,
  dateTo,
}: ExportProfitAndLossReportParams) {
  const flattenedRows = flattenNodes(nodes);

  if (!flattenedRows.length || !columns.length) {
    throw new Error("Нет данных для выгрузки.");
  }

  const layoutWidth = Math.max(columns.length + 1, 8);
  const rows = [
    padRow(["Отчет о прибылях и убытках"], layoutWidth),
    padRow(
      [`Период: ${periodLabel}. Метод формирования: ${reportTypeLabel}.`],
      layoutWidth,
    ),
    padRow([], layoutWidth),
    padRow(
      [
        "Выручка",
        "",
        "Прямые расходы",
        "",
        "Чистая прибыль",
        "",
        "Рентабельность",
      ],
      layoutWidth,
    ),
    padRow(
      [
        summary.IncomeSum,
        "",
        summary.DirectExpensesSum,
        "",
        summary.NetProfitSum,
        "",
        summary.NetProfitMargin,
      ],
      layoutWidth,
    ),
    padRow(
      [
        "Период",
        periodLabel,
        "Метод",
        reportTypeLabel,
        "Периодов",
        columns.filter((column) => !column.isTotal).length,
        "Строк",
        flattenedRows.length,
      ],
      layoutWidth,
    ),
    padRow([], layoutWidth),
    padRow(["Статья", ...columns.map((column) => column.header)], layoutWidth),
    ...flattenedRows.map((row) =>
      padRow(
        [
          getNodeTitle(row),
          ...columns.map((column) =>
            getNumberValue(row.node.data?.[column.field]),
          ),
        ],
        layoutWidth,
      ),
    ),
    padRow([], layoutWidth),
    padRow(["Разработано платформой Финтандем"], layoutWidth),
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(rows, { sheetStubs: true });
  const lastColumn = layoutWidth - 1;
  const lastDataRow = HEADER_ROW + flattenedRows.length;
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

  worksheet["!cols"] = [
    { wch: 38 },
    ...columns.map((column) => ({
      wch: column.isTotal ? 18 : 16,
    })),
    ...Array(Math.max(0, layoutWidth - columns.length - 1)).fill({ wch: 4 }),
  ];

  worksheet["!rows"] = rows.map((_, index) => {
    if (index === TITLE_ROW) return { hpt: 28 };
    if (index === SUBTITLE_ROW) return { hpt: 24 };
    if (index === METRIC_LABEL_ROW) return { hpt: 22 };
    if (index === METRIC_VALUE_ROW) return { hpt: 28 };
    if (index === HEADER_ROW) return { hpt: 34 };
    if (index === signatureRow) return { hpt: 30 };
    return { hpt: 24 };
  });

  worksheet["!autofilter"] = {
    ref: XLSX.utils.encode_range({
      s: { r: HEADER_ROW, c: 0 },
      e: { r: lastDataRow, c: columns.length },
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

  worksheet["!freeze"] = { xSplit: 1, ySplit: HEADER_ROW + 1 };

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
    numFmt: MONEY_FORMAT,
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
    numFmt: PERCENT_FORMAT,
  };
  getCell(worksheet, META_ROW, 5).s = {
    ...metaValueStyle,
    numFmt: INTEGER_FORMAT,
  };
  getCell(worksheet, META_ROW, 7).s = {
    ...metaValueStyle,
    numFmt: INTEGER_FORMAT,
  };

  for (let column = 0; column <= columns.length; column += 1) {
    getCell(worksheet, HEADER_ROW, column).s = headerStyle;
  }

  flattenedRows.forEach((row, rowIndex) => {
    const sheetRow = HEADER_ROW + 1 + rowIndex;
    const values = [
      getNodeTitle(row),
      ...columns.map((column) => getNumberValue(row.node.data?.[column.field])),
    ];

    values.forEach((value, columnIndex) => {
      getCell(worksheet, sheetRow, columnIndex).s = getTableCellStyle(
        row,
        columnIndex,
        value,
        rowIndex,
      );
    });
  });

  const workbook = XLSX.utils.book_new();
  workbook.Props = {
    Title: "Отчет о прибылях и убытках",
    Subject: `${reportTypeLabel} за период ${periodLabel}`,
    Author: "Финтандем",
    Company: "Финтандем",
    CreatedDate: new Date(),
  };

  XLSX.utils.book_append_sheet(workbook, worksheet, "ОПиУ");
  XLSX.writeFile(workbook, getFileName(reportType, dateFrom, dateTo), {
    bookType: "xlsx",
    cellStyles: true,
    compression: true,
  });
}
