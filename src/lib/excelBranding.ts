import * as XLSX from "xlsx-js-style";

type CellStyle = XLSX.CellStyle;
type CellObject = XLSX.CellObject;
type Worksheet = XLSX.WorkSheet;
type Workbook = XLSX.WorkBook;

type BrandedWorksheetOptions = {
  columnWidths?: XLSX.ColInfo[];
  headers?: string[];
  stampRowGap?: number;
};

type BrandedWorkbookOptions = BrandedWorksheetOptions & {
  props?: Workbook["Props"];
};

export const EXCEL_BRAND_COMPANY = "ФинТандем";
export const EXCEL_BRAND_STAMP_TEXT = `Разработано в ${EXCEL_BRAND_COMPANY}`;

const createBorder = (rgb = "7DD3FC"): NonNullable<CellStyle["border"]> => ({
  top: { style: "thin", color: { rgb } },
  bottom: { style: "thin", color: { rgb } },
  left: { style: "thin", color: { rgb } },
  right: { style: "thin", color: { rgb } },
});

const headerStyle: CellStyle = {
  font: { bold: true, color: { rgb: "FFFFFF" }, name: "Arial", sz: 10 },
  fill: { fgColor: { rgb: "1D4ED8" }, patternType: "solid" },
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
  border: createBorder("1E40AF"),
};

const stampStyle: CellStyle = {
  font: {
    bold: true,
    color: { rgb: "FFFFFF" },
    italic: true,
    name: "Arial",
    sz: 13,
  },
  fill: { fgColor: { rgb: "0F766E" }, patternType: "solid" },
  alignment: { horizontal: "right", vertical: "center" },
  border: createBorder("14B8A6"),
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

const ensureWorksheetRange = (
  worksheet: Worksheet,
  row: number,
  column: number,
) => {
  const range = worksheet["!ref"]
    ? XLSX.utils.decode_range(worksheet["!ref"])
    : {
        s: { r: row, c: column },
        e: { r: row, c: column },
      };

  range.s.r = Math.min(range.s.r, row);
  range.s.c = Math.min(range.s.c, column);
  range.e.r = Math.max(range.e.r, row);
  range.e.c = Math.max(range.e.c, column);
  worksheet["!ref"] = XLSX.utils.encode_range(range);
};

const getWorksheetWidth = (worksheet: Worksheet, fallbackWidth = 1) => {
  if (!worksheet["!ref"]) {
    return Math.max(fallbackWidth, 1);
  }

  const range = XLSX.utils.decode_range(worksheet["!ref"]);
  return Math.max(range.e.c + 1, fallbackWidth, 1);
};

const getNextWorksheetRow = (worksheet: Worksheet) => {
  if (!worksheet["!ref"]) {
    return 0;
  }

  const range = XLSX.utils.decode_range(worksheet["!ref"]);
  return range.e.r + 1;
};

export function styleExcelHeaderRow(
  worksheet: Worksheet,
  { rowIndex = 0, width }: { rowIndex?: number; width?: number } = {},
) {
  const rowWidth = width ?? getWorksheetWidth(worksheet);

  for (let column = 0; column < rowWidth; column += 1) {
    getCell(worksheet, rowIndex, column).s = headerStyle;
    ensureWorksheetRange(worksheet, rowIndex, column);
  }

  worksheet["!rows"] ??= [];
  worksheet["!rows"][rowIndex] = {
    ...worksheet["!rows"][rowIndex],
    hpt: Math.max(worksheet["!rows"][rowIndex]?.hpt ?? 0, 28),
  };
}

export function appendExcelBrandStamp(
  worksheet: Worksheet,
  { rowIndex, width }: { rowIndex?: number; width?: number } = {},
) {
  const stampRow = rowIndex ?? getNextWorksheetRow(worksheet) + 1;
  const stampWidth = width ?? getWorksheetWidth(worksheet);

  for (let column = 0; column < stampWidth; column += 1) {
    const cell = getCell(worksheet, stampRow, column);
    cell.s = stampStyle;

    if (column === 0) {
      cell.t = "s";
      cell.v = EXCEL_BRAND_STAMP_TEXT;
    }

    ensureWorksheetRange(worksheet, stampRow, column);
  }

  worksheet["!merges"] ??= [];

  if (stampWidth > 1) {
    worksheet["!merges"].push({
      s: { r: stampRow, c: 0 },
      e: { r: stampRow, c: stampWidth - 1 },
    });
  }

  worksheet["!rows"] ??= [];
  worksheet["!rows"][stampRow] = {
    ...worksheet["!rows"][stampRow],
    hpt: 30,
  };

  return stampRow;
}

export function createBrandedWorksheetFromJson<
  Row extends Record<string, unknown>,
>(
  rows: Row[],
  { columnWidths, headers, stampRowGap = 1 }: BrandedWorksheetOptions = {},
) {
  const worksheet =
    rows.length || !headers?.length
      ? XLSX.utils.json_to_sheet(
          rows,
          headers ? { header: headers } : undefined,
        )
      : XLSX.utils.aoa_to_sheet([headers], { sheetStubs: true });
  const width = Math.max(
    columnWidths?.length ?? 0,
    headers?.length ?? 0,
    rows[0] ? Object.keys(rows[0]).length : 0,
    getWorksheetWidth(worksheet),
  );

  if (columnWidths?.length) {
    worksheet["!cols"] = columnWidths;
  }

  styleExcelHeaderRow(worksheet, { width });
  appendExcelBrandStamp(worksheet, {
    rowIndex: getNextWorksheetRow(worksheet) + stampRowGap,
    width,
  });

  return worksheet;
}

export function createBrandedWorkbookFromJson<
  Row extends Record<string, unknown>,
>(rows: Row[], sheetName: string, options: BrandedWorkbookOptions = {}) {
  const worksheet = createBrandedWorksheetFromJson(rows, options);
  const workbook = XLSX.utils.book_new();

  workbook.Props = {
    ...options.props,
    Author: options.props?.Author ?? EXCEL_BRAND_COMPANY,
    Company: options.props?.Company ?? EXCEL_BRAND_COMPANY,
    CreatedDate: options.props?.CreatedDate ?? new Date(),
  };

  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  return workbook;
}

export function writeBrandedWorkbook(workbook: Workbook, fileName: string) {
  workbook.Props = {
    ...workbook.Props,
    Author: workbook.Props?.Author ?? EXCEL_BRAND_COMPANY,
    Company: workbook.Props?.Company ?? EXCEL_BRAND_COMPANY,
    CreatedDate: workbook.Props?.CreatedDate ?? new Date(),
  };

  XLSX.writeFile(workbook, fileName, {
    bookType: "xlsx",
    cellStyles: true,
    compression: true,
  });
}
