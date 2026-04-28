export type CostPriceRowStatus = "unchanged" | "edited" | "deleted";

export interface CostPriceItem {
  guid: string;
  barcode: string | null;
  wbArticle: string | null;
  brandName: string | null;
  sellersArticle: string | null;
  size: string | null;
  subjectName: string | null;
  deliveryNumber: string | number | null;
  costPriceAmount: number | null;
  isDeleted: boolean;
  reportDate: string | null;
  realizationReportId: number | null;
  deliveryDate: string | null;
}

export interface CostPriceRow extends CostPriceItem {
  isEditing: boolean;
  isSelected: boolean;
  status: CostPriceRowStatus;
}

export interface CostPriceFilters {
  barcode: string;
  wbArticle: string;
  size: string;
  sellersArticle: string;
  brandName: string;
}

export interface CostPriceDateRange {
  dateFrom: Date | null;
  dateTo: Date | null;
}

export interface CostPriceUpdatePayload {
  guid: string;
  costPriceAmount: number;
  isDeleted: boolean;
}

export const EMPTY_COST_PRICE_FILTERS: CostPriceFilters = {
  barcode: "",
  wbArticle: "",
  size: "",
  sellersArticle: "",
  brandName: "",
};
