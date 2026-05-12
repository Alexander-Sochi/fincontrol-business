import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import * as XLSX from "xlsx-js-style";

type CellStyle = XLSX.CellStyle;
type CellObject = XLSX.CellObject;
type Worksheet = XLSX.WorkSheet;
type Workbook = XLSX.WorkBook;
type BrandStampedWorksheet = Worksheet & {
  __brandStamp?: {
    rowIndex: number;
    width: number;
  };
};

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
const EXCEL_STAMP_SVG = `<svg width="900" height="260" viewBox="0 0 900 260" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="18" y="18" width="864" height="224" rx="42" stroke="#2563EB" stroke-width="5"/>
  <rect x="30" y="30" width="840" height="200" rx="30" stroke="#93C5FD" stroke-width="2" opacity="0.7"/>
  <circle cx="95" cy="130" r="43" stroke="#2563EB" stroke-width="4"/>
  <text x="95" y="142" text-anchor="middle" font-family="Arial, sans-serif" font-size="31" font-weight="700" fill="#2563EB">FT</text>
  <text x="165" y="113" font-family="Arial, sans-serif" font-size="48" font-weight="700" fill="#0F172A">${EXCEL_BRAND_STAMP_TEXT}</text>
  <text x="165" y="156" font-family="Arial, sans-serif" font-size="23" font-weight="400" fill="#2563EB">финансовая платформа для бизнеса</text>
  <line x1="165" y1="192" x2="828" y2="192" stroke="#93C5FD" stroke-width="3" opacity="0.8"/>
</svg>`;
const EXCEL_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const STAMP_MEDIA_FILE_NAME = "stamp_fintandem.png";
const STAMP_MEDIA_PATH = `xl/media/${STAMP_MEDIA_FILE_NAME}`;
const STAMP_SOURCE_WIDTH_PX = 900;
const STAMP_SOURCE_HEIGHT_PX = 260;
const STAMP_IMAGE_WIDTH_PX = 520;
const STAMP_IMAGE_HEIGHT_PX = Math.round(
  (STAMP_IMAGE_WIDTH_PX * STAMP_SOURCE_HEIGHT_PX) / STAMP_SOURCE_WIDTH_PX,
);
const PIXEL_TO_EMU = 9525;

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
  const stampedWorksheet = worksheet as BrandStampedWorksheet;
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
    hpt: Math.max(worksheet["!rows"][stampRow]?.hpt ?? 0, 118),
  };
  stampedWorksheet.__brandStamp = {
    rowIndex: stampRow,
    width: stampWidth,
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

const getNextRelationshipId = (relsXml: string) => {
  const ids = [...relsXml.matchAll(/Id="rId(\d+)"/g)].map((match) =>
    Number(match[1]),
  );

  return `rId${Math.max(0, ...ids) + 1}`;
};

const createRelationshipsXml = () =>
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';

const appendRelationship = (
  relsXml: string,
  {
    id,
    type,
    target,
  }: {
    id: string;
    type: string;
    target: string;
  },
) =>
  relsXml.replace(
    "</Relationships>",
    `<Relationship Id="${id}" Type="${type}" Target="${target}"/></Relationships>`,
  );

const ensureContentTypeDefault = (
  contentTypesXml: string,
  extension: string,
  contentType: string,
) => {
  if (contentTypesXml.includes(`Extension="${extension}"`)) {
    return contentTypesXml;
  }

  return contentTypesXml.replace(
    "</Types>",
    `<Default Extension="${extension}" ContentType="${contentType}"/></Types>`,
  );
};

const ensureContentTypeOverride = (
  contentTypesXml: string,
  partName: string,
  contentType: string,
) => {
  if (contentTypesXml.includes(`PartName="${partName}"`)) {
    return contentTypesXml;
  }

  return contentTypesXml.replace(
    "</Types>",
    `<Override PartName="${partName}" ContentType="${contentType}"/></Types>`,
  );
};

const createStampDrawingXml = (drawingIndex: number, rowIndex: number) => {
  const widthEmu = STAMP_IMAGE_WIDTH_PX * PIXEL_TO_EMU;
  const heightEmu = STAMP_IMAGE_HEIGHT_PX * PIXEL_TO_EMU;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <xdr:oneCellAnchor>
    <xdr:from>
      <xdr:col>0</xdr:col>
      <xdr:colOff>0</xdr:colOff>
      <xdr:row>${rowIndex}</xdr:row>
      <xdr:rowOff>0</xdr:rowOff>
    </xdr:from>
    <xdr:ext cx="${widthEmu}" cy="${heightEmu}"/>
    <xdr:pic>
      <xdr:nvPicPr>
        <xdr:cNvPr id="${drawingIndex + 1}" name="${STAMP_MEDIA_FILE_NAME}" descr="${EXCEL_BRAND_STAMP_TEXT}"/>
        <xdr:cNvPicPr>
          <a:picLocks noChangeAspect="1"/>
        </xdr:cNvPicPr>
      </xdr:nvPicPr>
      <xdr:blipFill>
        <a:blip r:embed="rId1"/>
        <a:stretch>
          <a:fillRect/>
        </a:stretch>
      </xdr:blipFill>
      <xdr:spPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="${widthEmu}" cy="${heightEmu}"/>
        </a:xfrm>
        <a:prstGeom prst="rect">
          <a:avLst/>
        </a:prstGeom>
      </xdr:spPr>
    </xdr:pic>
    <xdr:clientData/>
  </xdr:oneCellAnchor>
</xdr:wsDr>`;
};

const createStampDrawingRelsXml = () =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${STAMP_MEDIA_FILE_NAME}"/>
</Relationships>`;

const createStampPng = async () => {
  const imageUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    EXCEL_STAMP_SVG,
  )}`;
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const nextImage = new Image();

    nextImage.onload = () => resolve(nextImage);
    nextImage.onerror = () =>
      reject(new Error("Не удалось подготовить штамп."));
    nextImage.src = imageUrl;
  });
  const canvas = document.createElement("canvas");

  canvas.width = STAMP_SOURCE_WIDTH_PX;
  canvas.height = STAMP_SOURCE_HEIGHT_PX;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Не удалось подготовить штамп.");
  }

  context.drawImage(image, 0, 0, STAMP_SOURCE_WIDTH_PX, STAMP_SOURCE_HEIGHT_PX);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((nextBlob) => {
      if (nextBlob) {
        resolve(nextBlob);
        return;
      }

      reject(new Error("Не удалось подготовить штамп."));
    }, "image/png");
  });

  return new Uint8Array(await blob.arrayBuffer());
};

const injectStampIntoWorkbookBuffer = async (
  workbook: Workbook,
  workbookBuffer: ArrayBuffer,
) => {
  const sheetStamps = workbook.SheetNames.map((sheetName, index) => {
    const worksheet = workbook.Sheets[sheetName] as
      | BrandStampedWorksheet
      | undefined;

    return worksheet?.__brandStamp
      ? {
          sheetIndex: index + 1,
          ...worksheet.__brandStamp,
        }
      : null;
  }).filter(Boolean) as Array<{
    rowIndex: number;
    sheetIndex: number;
    width: number;
  }>;

  if (!sheetStamps.length) {
    return new Uint8Array(workbookBuffer);
  }

  const zip = unzipSync(new Uint8Array(workbookBuffer));
  let contentTypesXml = strFromU8(zip["[Content_Types].xml"]);

  contentTypesXml = ensureContentTypeDefault(
    contentTypesXml,
    "png",
    "image/png",
  );

  zip[STAMP_MEDIA_PATH] = await createStampPng();

  sheetStamps.forEach((stamp, drawingIndex) => {
    const sheetPath = `xl/worksheets/sheet${stamp.sheetIndex}.xml`;
    const sheetRelsPath = `xl/worksheets/_rels/sheet${stamp.sheetIndex}.xml.rels`;
    const drawingPath = `xl/drawings/drawing${drawingIndex + 1}.xml`;
    const drawingRelsPath = `xl/drawings/_rels/drawing${drawingIndex + 1}.xml.rels`;

    if (!zip[sheetPath]) {
      return;
    }

    const drawingRelationshipId = zip[sheetRelsPath]
      ? getNextRelationshipId(strFromU8(zip[sheetRelsPath]))
      : "rId1";
    const currentSheetRelsXml = zip[sheetRelsPath]
      ? strFromU8(zip[sheetRelsPath])
      : createRelationshipsXml();
    const nextSheetRelsXml = appendRelationship(currentSheetRelsXml, {
      id: drawingRelationshipId,
      type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing",
      target: `../drawings/drawing${drawingIndex + 1}.xml`,
    });
    const sheetXml = strFromU8(zip[sheetPath]);
    const nextSheetXml = sheetXml.replace(
      "</worksheet>",
      `<drawing r:id="${drawingRelationshipId}"/></worksheet>`,
    );

    zip[sheetPath] = strToU8(nextSheetXml);
    zip[sheetRelsPath] = strToU8(nextSheetRelsXml);
    zip[drawingPath] = strToU8(
      createStampDrawingXml(drawingIndex, stamp.rowIndex),
    );
    zip[drawingRelsPath] = strToU8(createStampDrawingRelsXml());
    contentTypesXml = ensureContentTypeOverride(
      contentTypesXml,
      `/xl/drawings/drawing${drawingIndex + 1}.xml`,
      "application/vnd.openxmlformats-officedocument.drawing+xml",
    );
  });

  zip["[Content_Types].xml"] = strToU8(contentTypesXml);

  return zipSync(zip, { level: 6 });
};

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
    Author: workbook.Props?.Author ?? EXCEL_BRAND_COMPANY,
    Company: workbook.Props?.Company ?? EXCEL_BRAND_COMPANY,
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
  const stampedBuffer = await injectStampIntoWorkbookBuffer(
    workbook,
    workbookBuffer,
  );

  saveWorkbookBuffer(stampedBuffer, fileName);
}
