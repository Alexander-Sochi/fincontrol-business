import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import * as XLSX from "xlsx-js-style";

type CellStyle = XLSX.CellStyle;
type CellObject = XLSX.CellObject;
type Worksheet = XLSX.WorkSheet;
type Workbook = XLSX.WorkBook;

type BrandedWorksheetOptions = {
  columnWidths?: XLSX.ColInfo[];
  headers?: string[];
  /**
   * @deprecated Kept only for backward compatibility with old export calls.
   * Excel files are no longer stamped.
   */
  stampRowGap?: number;
};

type BrandedWorkbookOptions = BrandedWorksheetOptions & {
  props?: Workbook["Props"];
};

const EXCEL_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const REMOVED_EXCEL_STAMP_TEXT = "Разработано в ФинТандем";
const REMOVED_EXCEL_STAMP_MEDIA_FILE_NAME = "stamp_fintandem.png";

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

export function createBrandedWorksheetFromJson<
  Row extends Record<string, unknown>,
>(rows: Row[], { columnWidths, headers }: BrandedWorksheetOptions = {}) {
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

  return worksheet;
}

export function createBrandedWorkbookFromJson<
  Row extends Record<string, unknown>,
>(rows: Row[], sheetName: string, options: BrandedWorkbookOptions = {}) {
  const worksheet = createBrandedWorksheetFromJson(rows, options);
  const workbook = XLSX.utils.book_new();

  workbook.Props = {
    ...options.props,
    CreatedDate: options.props?.CreatedDate ?? new Date(),
  };

  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  return workbook;
}

const decodeXmlText = (value: string) =>
  value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const getXmlAttribute = (tag: string, name: string) => {
  const escapedName = name.replace(/:/g, "\\:");
  const match = tag.match(new RegExp(`\\b${escapedName}="([^"]*)"`, "i"));
  return match?.[1] ?? null;
};

const stripXmlTags = (xml: string) => xml.replace(/<[^>]+>/g, "");

const getStampSharedStringIndexes = (
  zip: Record<string, Uint8Array>,
): Set<number> => {
  const sharedStringsFile = zip["xl/sharedStrings.xml"];
  const indexes = new Set<number>();

  if (!sharedStringsFile) {
    return indexes;
  }

  const sharedStringsXml = strFromU8(sharedStringsFile);
  let index = 0;

  sharedStringsXml.replace(/<si\b[\s\S]*?<\/si>/g, (sharedStringXml) => {
    const value = decodeXmlText(stripXmlTags(sharedStringXml));

    if (value.includes(REMOVED_EXCEL_STAMP_TEXT)) {
      indexes.add(index);
    }

    index += 1;
    return sharedStringXml;
  });

  return indexes;
};

const clearStampSharedStringsXml = (sharedStringsXml: string) => {
  let changed = false;
  const nextSharedStringsXml = sharedStringsXml.replace(
    /<si\b[\s\S]*?<\/si>/g,
    (sharedStringXml) => {
      const value = decodeXmlText(stripXmlTags(sharedStringXml));

      if (!value.includes(REMOVED_EXCEL_STAMP_TEXT)) {
        return sharedStringXml;
      }

      changed = true;
      return "<si><t></t></si>";
    },
  );

  return {
    changed,
    sharedStringsXml: nextSharedStringsXml,
  };
};

const hasStampSharedStringCell = (
  rowXml: string,
  stampSharedStringIndexes: Set<number>,
) => {
  if (!stampSharedStringIndexes.size) {
    return false;
  }

  return [...rowXml.matchAll(/<c\b[^>]*\bt="s"[^>]*>[\s\S]*?<\/c>/g)].some(
    ([cellXml]) => {
      const valueMatch = cellXml.match(/<v>(\d+)<\/v>/);

      if (!valueMatch?.[1]) {
        return false;
      }

      return stampSharedStringIndexes.has(Number(valueMatch[1]));
    },
  );
};

const isStampRow = (rowXml: string, stampSharedStringIndexes: Set<number>) =>
  decodeXmlText(stripXmlTags(rowXml)).includes(REMOVED_EXCEL_STAMP_TEXT) ||
  hasStampSharedStringCell(rowXml, stampSharedStringIndexes);

const getRowsFromCellRange = (range: string) =>
  [...range.matchAll(/[A-Z]+(\d+)/gi)].map((match) => Number(match[1]));

const removeStampMerges = (sheetXml: string, removedRows: Set<number>) => {
  if (!removedRows.size) {
    return sheetXml;
  }

  const withoutStampMerges = sheetXml.replace(
    /<mergeCell\b[^>]*\/>/g,
    (mergeXml) => {
      const ref = getXmlAttribute(mergeXml, "ref");

      if (!ref) {
        return mergeXml;
      }

      const mergeRows = getRowsFromCellRange(ref);
      const touchesRemovedRow = mergeRows.some((row) => removedRows.has(row));

      return touchesRemovedRow ? "" : mergeXml;
    },
  );

  return withoutStampMerges.replace(
    /<mergeCells\b([^>]*)>([\s\S]*?)<\/mergeCells>/g,
    (_mergeCellsXml, attributes: string, body: string) => {
      const count = body.match(/<mergeCell\b/g)?.length ?? 0;

      if (!count) {
        return "";
      }

      const nextAttributes = /\bcount="/i.test(attributes)
        ? attributes.replace(/\bcount="[^"]*"/i, `count="${count}"`)
        : `${attributes} count="${count}"`;

      return `<mergeCells${nextAttributes}>${body}</mergeCells>`;
    },
  );
};

const removeStampRowsFromSheetXml = (
  sheetXml: string,
  stampSharedStringIndexes: Set<number>,
) => {
  const removedRows = new Set<number>();
  const nextSheetXml = sheetXml.replace(
    /<row\b[^>]*\br="(\d+)"[^>]*>[\s\S]*?<\/row>/g,
    (rowXml, rowNumber: string) => {
      if (!isStampRow(rowXml, stampSharedStringIndexes)) {
        return rowXml;
      }

      removedRows.add(Number(rowNumber));
      return "";
    },
  );

  return {
    changed: removedRows.size > 0,
    sheetXml: removeStampMerges(nextSheetXml, removedRows),
  };
};

const getDrawingPathFromRelationshipTarget = (target: string) => {
  const drawingFileName = target.split(/[\\/]/).pop();
  return drawingFileName ? `xl/drawings/${drawingFileName}` : null;
};

const removeStampDrawingReferences = (
  sheetXml: string,
  relationshipIds: Set<string>,
) => {
  if (!relationshipIds.size) {
    return sheetXml;
  }

  return sheetXml.replace(/<drawing\b[^>]*\/>/g, (drawingXml) => {
    const relationshipId = getXmlAttribute(drawingXml, "r:id");

    return relationshipId && relationshipIds.has(relationshipId)
      ? ""
      : drawingXml;
  });
};

const removeStampRelationships = (
  relationshipsXml: string,
  removedDrawingPaths: Set<string>,
) => {
  const removedRelationshipIds = new Set<string>();
  const nextRelationshipsXml = relationshipsXml.replace(
    /<Relationship\b[^>]*\/>/g,
    (relationshipXml) => {
      const id = getXmlAttribute(relationshipXml, "Id");
      const type = getXmlAttribute(relationshipXml, "Type");
      const target = getXmlAttribute(relationshipXml, "Target");
      const drawingPath = target
        ? getDrawingPathFromRelationshipTarget(target)
        : null;

      if (
        id &&
        type?.includes("/drawing") &&
        drawingPath &&
        removedDrawingPaths.has(drawingPath)
      ) {
        removedRelationshipIds.add(id);
        return "";
      }

      return relationshipXml;
    },
  );

  return {
    relationshipIds: removedRelationshipIds,
    relationshipsXml: nextRelationshipsXml,
  };
};

const removeStampContentTypeOverrides = (
  contentTypesXml: string,
  removedDrawingPaths: Set<string>,
) =>
  contentTypesXml.replace(/<Override\b[^>]*\/>/g, (overrideXml) => {
    const partName = getXmlAttribute(overrideXml, "PartName")?.replace(
      /^\//,
      "",
    );

    return partName && removedDrawingPaths.has(partName) ? "" : overrideXml;
  });

export async function removeExcelBrandingFromBlob(blob: Blob) {
  let zip: Record<string, Uint8Array>;

  try {
    zip = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  } catch {
    return blob;
  }

  if (!zip["[Content_Types].xml"]) {
    return blob;
  }

  let changed = false;
  const stampSharedStringIndexes = getStampSharedStringIndexes(zip);
  const removedDrawingPaths = new Set<string>();

  if (stampSharedStringIndexes.size && zip["xl/sharedStrings.xml"]) {
    const clearedSharedStrings = clearStampSharedStringsXml(
      strFromU8(zip["xl/sharedStrings.xml"]),
    );

    if (clearedSharedStrings.changed) {
      zip["xl/sharedStrings.xml"] = strToU8(
        clearedSharedStrings.sharedStringsXml,
      );
      changed = true;
    }
  }

  Object.keys(zip).forEach((path) => {
    if (!/^xl\/drawings\/drawing\d+\.xml$/i.test(path)) {
      return;
    }

    const drawingXml = strFromU8(zip[path]);

    if (
      drawingXml.includes(REMOVED_EXCEL_STAMP_TEXT) ||
      drawingXml.includes(REMOVED_EXCEL_STAMP_MEDIA_FILE_NAME)
    ) {
      removedDrawingPaths.add(path);
      delete zip[path];
      delete zip[`xl/drawings/_rels/${path.split("/").pop()}.rels`];
      changed = true;
    }
  });

  Object.keys(zip).forEach((path) => {
    if (
      path.startsWith("xl/media/") &&
      path.endsWith(REMOVED_EXCEL_STAMP_MEDIA_FILE_NAME)
    ) {
      delete zip[path];
      changed = true;
    }
  });

  Object.keys(zip).forEach((path) => {
    if (!/^xl\/worksheets\/sheet\d+\.xml$/i.test(path)) {
      return;
    }

    const currentSheetXml = strFromU8(zip[path]);
    const withoutStampRows = removeStampRowsFromSheetXml(
      currentSheetXml,
      stampSharedStringIndexes,
    );

    if (withoutStampRows.changed) {
      zip[path] = strToU8(withoutStampRows.sheetXml);
      changed = true;
    }
  });

  if (removedDrawingPaths.size) {
    Object.keys(zip).forEach((path) => {
      const sheetRelationshipMatch = path.match(
        /^xl\/worksheets\/_rels\/sheet(\d+)\.xml\.rels$/i,
      );

      if (!sheetRelationshipMatch?.[1]) {
        return;
      }

      const { relationshipIds, relationshipsXml } = removeStampRelationships(
        strFromU8(zip[path]),
        removedDrawingPaths,
      );

      if (!relationshipIds.size) {
        return;
      }

      zip[path] = strToU8(relationshipsXml);

      const sheetPath = `xl/worksheets/sheet${sheetRelationshipMatch[1]}.xml`;

      if (zip[sheetPath]) {
        zip[sheetPath] = strToU8(
          removeStampDrawingReferences(
            strFromU8(zip[sheetPath]),
            relationshipIds,
          ),
        );
      }

      changed = true;
    });

    zip["[Content_Types].xml"] = strToU8(
      removeStampContentTypeOverrides(
        strFromU8(zip["[Content_Types].xml"]),
        removedDrawingPaths,
      ),
    );
  }

  if (!changed) {
    return blob;
  }

  return new Blob([zipSync(zip, { level: 6 })], {
    type: blob.type || EXCEL_MIME_TYPE,
  });
}

const saveWorkbookBuffer = (buffer: Uint8Array, fileName: string) => {
  const arrayBuffer = new ArrayBuffer(buffer.byteLength);

  new Uint8Array(arrayBuffer).set(buffer);

  const blob = new Blob([arrayBuffer], { type: EXCEL_MIME_TYPE });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export async function writeBrandedWorkbook(
  workbook: Workbook,
  fileName: string,
) {
  workbook.Props = {
    ...workbook.Props,
    CreatedDate: workbook.Props?.CreatedDate ?? new Date(),
  };

  if (typeof document === "undefined") {
    XLSX.writeFile(workbook, fileName, {
      bookType: "xlsx",
      cellStyles: true,
      compression: true,
    });
    return;
  }

  const workbookBuffer = XLSX.write(workbook, {
    bookType: "xlsx",
    cellStyles: true,
    compression: true,
    type: "array",
  });

  saveWorkbookBuffer(new Uint8Array(workbookBuffer), fileName);
}
