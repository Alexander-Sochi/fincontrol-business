export interface SelfPurchase {
  guid: string;
  srId: string | null;
  category: string | null;
  articleWb: string | number | null;
  sellersArticle: string | null;
  size: string | null;
  barcode: string | null;
  saleDt: string | null;
  reportDate: string | null;
  logisticWb: number | null;
  priceBeforeSPP: number | null;
  priceWithSPP: number | null;
  toTransfer: number | null;
  acquiring: number | null;
  costPrice: number | null;
  commissionWb: number | null;
}
