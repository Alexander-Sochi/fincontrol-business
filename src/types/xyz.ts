export type XyzInterval = "Day" | "Week" | "Month";
export type XyzCategory = "X" | "Y" | "Z";
export type XyzCategoryFilter = "All" | XyzCategory;

export interface XyzBucket {
  dateFrom: string;
  dateTo: string;
  sales: number;
  returns: number;
}

export interface XyzRowKey {
  barcode: string;
  subjectName: string;
  saName: string;
  tsName: string;
}

export interface XyzRow {
  key: XyzRowKey;
  totalSales: number;
  totalReturns: number;
  averageSales: number;
  standardDeviation: number;
  coefficientOfVariation: number | null;
  category: XyzCategory;
  buckets: XyzBucket[];
}

export interface XyzReportResponse {
  dateFrom: string;
  dateTo: string;
  interval: string;
  bucketCount: number;
  thresholds: {
    xMaxPercent: number;
    yMaxPercent: number;
  };
  totals: Record<XyzCategory, number>;
  rows: XyzRow[];
}

export interface XyzReportParams {
  dateFrom: string;
  dateTo: string;
  interval: XyzInterval;
}
