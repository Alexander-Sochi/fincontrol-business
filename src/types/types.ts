import { statusData } from "@/app/data-input/journal/TransactionLog/TransactionLog";

/* ---------------------------- Пользователи ---------------------------- */
export interface UserWithLicense extends User {
  LicenseDateStart: string;
  LicenseDateStop: string;
  LicensePrice: number;
  LicenseTypeName: string;
  LicensePricePerMonth?: number | null;
  LicensePeriodMonths?: number | null;
  LicenseNextPaymentAmount?: number | null;
}

export interface User extends FetchedUser {
  PhoneNumber: number | null;
  CompanyName: string;
  CompanyId: string;
}

export interface FetchedUser {
  FirstName: string;
  LastName: string;
  Email: string;
  Roles: string[];
  IsActive: boolean;
}

export interface FetchedRole {
  Id: string;
  Name: string;
  NormalizedName: string;
  ConcurrencyStamp: null;
}

export interface NewUser {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: string;
}

/* ---------------------------- Банковские счета ---------------------------- */
export interface AccountInformationsData {
  id: string;
  name: string;
  bankName: string;
  bic: string;
  correspondentAccount: string;
  accountNumber: string;
  remainder: number;
  balanceDate: string;
  isDeleted: boolean;
  balanceFromDdsReportChangedAt?: string | number | null;
  lastBalanceChangedAt?: string | number | null;
}

export interface AccountInformationsDataModifySate
  extends AccountInformationsData {
  isEditing?: boolean;
  onEdit?: () => void;
}

/* ---------------------------- Справочники ---------------------------- */

export type ActivityType =
  | "Operating"
  | "Investment"
  | "Financial"
  | "TechnicalOperations"
  | "PersonalIncomeExpenses";

export type TypeOfPayment = "None" | "Incoming" | "Outcoming";

export type IncomeStatementSection =
  | "DirectExpense"
  | "IndirectExpense"
  | "OtherExpense"
  | "Revenue"
  | "OtherIncome"
  | "Excluded";

export const ActivityTypeLabels: Record<ActivityType, string> = {
  Operating: "Операционная",
  Investment: "Инвестиционная",
  Financial: "Финансовая",
  TechnicalOperations: "Технические операции",
  PersonalIncomeExpenses: "Личные доходы / расходы",
};

export const TypeOfPaymentLabels: Record<TypeOfPayment, string> = {
  None: "—",
  Incoming: "Поступление",
  Outcoming: "Расход",
};

export const IncomeStatementLabels: Record<IncomeStatementSection, string> = {
  DirectExpense: "Прямой расход",
  IndirectExpense: "Косвенный расход",
  OtherExpense: "Прочий расход",
  Revenue: "Выручка",
  OtherIncome: "Прочий доход",
  Excluded: "Исключить",
};

export interface TreeItemData {
  id: string;
  name: string;
  activityType?: ActivityType; // ✅ только у категорий
  typeOfPayment?: TypeOfPayment; // ✅ только у подкатегорий
  incomeStatementSection?: IncomeStatementSection;
  isSystem: boolean;
  systemCode?: string;
  isGroup: boolean;
  description?: string;
  isDeleted: boolean;
  parentId?: string; // ✅ только у подкатегорий
  children: TreeItemData[];
}

export interface DirectionItemData {
  id: string;
  name: string;
  isGroup: boolean;
  isDeleted: boolean;
  children: DirectionItemData[];
}

export interface TaxRateData {
  id: number | string;
  name: string;
  value: number;
  periodStart: string;
  periodEnd: string;
  isDeleted: boolean;
}

export interface TaxRateDataModifyState extends TaxRateData {
  isEditing?: boolean;
  onEdit?: () => void;
}

/* ---------------------------- Контрагенты ---------------------------- */
export interface ContractorData {
  id: string;
  name: string;
  fullName: string;
  contactPerson: string;
  email: string;
  comment: string;
  inn: string;
  kpp: string;
  ogrn: string;
  juridicalAddress: string;
  withNds: boolean;
  okved: string;
}

export interface ContractorDataModifyState extends ContractorData {
  isDeleted?: boolean;
  isEditing?: boolean;
}

/* ---------------------------- Транзакции ---------------------------- */
export interface TransactionLogData {
  id: string;
  paymentDate: string;
  accountId: string;
  periodOpu: string | null;
  ddsDirectoryId: string;
  paymentAmount: number;
  directionsId: string;
  taxRateId: string | null;
  contractorsId: string | null;
  whatPayingFor: string | null;
  comment: string | null;
  isDeleted: boolean;
  [key: string]: string | number | boolean | null;
}

export interface TransactionLogDataModifyState extends TransactionLogData {
  isEditing: boolean;
  isSelected: boolean;
  status: statusData;
}

export interface filterTransaction {
  dateFrom: string;
  dateTo: string;
  accountId: string;
  periodOpu?: string;
  ddsDirectoryId: string;
  typeOfPayment: TypeOfPayment;
}

export interface AdditionalDataTransaction {
  accounts: AccountInformationsData[];
  ddsDirectory: TreeItemData[];
  directions: DirectionItemData[];
  taxRate: TaxRateData[];
  contractors: ContractorData[];
}

export interface FiltersTransaction {
  dateFrom: string | null;
  dateTo: string | null;
  accountId: string | null;
  ddsDirectoryId: string | null;
  typeOfPayment: string | null;
}

/* ---------------------------- Ключи API ---------------------------- */
export interface ApiKeysDataWb {
  id: string;
  companyId?: string;
  name: string;
  token: string;
  expiryDate: string | null;
  isDeleted: boolean | null;
  createdDate?: string | null;
  wildberriesTokenId?: string | null;
  wildberriesSellerId?: string | null;
  tokenType?: string | null;
  tokenFor?: string | null;
  isTest?: boolean | null;
  isReadOnly?: boolean | null;
  accessMask?: number | null;
  accessLevel?: string | null;
  tokenCreatedAt?: string | null;
  tokenCategories?: string[];
  isTokenActive?: boolean;
  tokenStatus?: string;
  testContourStatus?: string;
}
export interface ApiKeysDataOzon {
  id: string;
  name: string | null;
  clientId: string;
  isDeleted: boolean;
  createdDate?: string | null;
  companyId?: string;
  key: string;
}

export interface ApiKeyAccessCheckResponse {
  section: string;
  endpoint: string;
  isAvailable: boolean;
  statusCode?: number | null;
  message: string;
}

export interface ApiKeyInfoResponse {
  companyId: string;
  clientId: string;
  name?: string | null;
  keyMask: string;
  isDeleted?: boolean | null;
  createdDate?: string | null;
  checkedAt: string;
  isActive: boolean;
  availableSections: string[];
  accessChecks: ApiKeyAccessCheckResponse[];
}

export type CreateOzonApiKeyRequest = {
  name?: string | null;
  key: string;
  clientId: string;
};

export type UpdateOzonApiKeyRequest = {
  name?: string | null;
  key: string;
  clientId: string;
  isDeleted: boolean;
};

export type FieldNames = "name" | "token" | "clientId";

/* ---------------------------- DDS и Activity ---------------------------- */
export interface ResultItem {
  columnName: string;
  paymentAmount: number;
  paymentDate: string;
}

export interface PaymentItem {
  id: string;
  name: string;
  result: ResultItem[];
}

export interface Category {
  categoryName: string;
  articles: PaymentItem[];
}

export interface ActivityData {
  typeOfPayment_1: Category[];
  typeOfPayment_2: Category[];
  totalIncome: number;
  totalConsumption: number;
  income: { [key: string]: number } | undefined;
  consumption: { [key: string]: number } | undefined;
  incomeCount?: Record<string, number>;
  consumptionCount?: Record<string, number>;
  unknownCount?: Record<string, number>;
  unknownAmount?: Record<string, number>;
}

export interface DDSSection {
  income?: Record<string, number>;
  consumption?: Record<string, number>;
}

export interface FinancialReport {
  operating?: DDSSection;
  investment?: DDSSection;
  financial?: DDSSection;
  technicalOperations?: DDSSection;
  personalIncomeExpenses?: DDSSection;
}

export interface DDSData {
  operating?: ActivityData;
  investment?: ActivityData;
  financial?: ActivityData;
  technicalOperations?: ActivityData;
  personalIncomeExpenses?: ActivityData;
  unallocated?: ActivityData;
  saldo?: Record<string, number>;
  financialReport?: FinancialReport;
}
export interface DDSFilters {
  accountId: string | null;
  month: string | null;
}
export interface ActivityLabels {
  startPeriod: string;
  operating: string;
  investment: string;
  financial: string;
  technicalOperations: string;
  personalIncomeExpenses: string;
  unallocated: string;
  endPeriod: string;
}

/* ---------------------------- Логистика ---------------------------- */
export interface LogisticReport {
  bonusTypeName: string;
  id: number;
  deliveryRub: number;
}

/* ---------------------------- Новый блок P&L ---------------------------- */
export interface PaymentResult {
  paymentDate: string; // например, "2025-08"
  paymentAmount: number;
}

export interface IncomeArticle {
  id: string;
  name: string;
  result: PaymentResult[];
}

export interface IncomeCategory {
  categoryName: string;
  articles: IncomeArticle[];
}

export interface OperationalIncome {
  totalIncome: number;
  incomeDetail?: IncomeCategory[];
}

export interface ExpenseArticle {
  id: string;
  name: string;
  result: PaymentResult[];
}

export interface ExpenseCategory {
  categoryName: string;
  articles: ExpenseArticle[];
}

export interface OperationalExpenses {
  totalExpenses: number;
  expensesDetail?: ExpenseCategory[];
}
export interface OperationalProfit {
  debtServiceExpenses?: number;
  depreciationAndLeasing?: number;
}
export interface Income {
  income: number;
  incomeDetailing?: IncomeDetailing[];
}
export interface DirectExpenses {
  directExpensesSum: number;
  directExpensesDetail?: DirectExpensesDetail[];
}
/* ---------------------------- Основной тип P&L ---------------------------- */
export interface SalesAnalyticsResponse {
  successfulSalesCount: number;
  averageRetailPricePerSale: number;
  averageRetailAmountPerSale: number;
  saleAmount: number;
  grossMargin: number;
  dateFrom: string; // "YYYY.MM"
  income?: Income[];
  directExpenses?: DirectExpenses[];
  operationalIncome?: OperationalIncome;
  operationalExpenses?: OperationalExpenses;
  pnlPayableAmount?: number;
  pnlWbDiscrepancy?: number;
  operationalProfit?: number;
  debtServiceExpenses?: number;
  depreciationAndLeasing?: number;
  profitBeforeTax?: number;
  nds?: number;
  incomeWithoutNds?: number;
  taxesExceptSalary?: number;
  netProfit?: number;
  dividendsPaid?: number;
  retainedEarnings?: number;
  accumulatedProfit?: number;
  sellerPayoutAmountLK?: number;
}

/* ---------------------------- Подтипы для P&L ---------------------------- */
// interface IncomeData {
//   income: number;
//   incomeDetailing: IncomeDetailing[];
// }

interface IncomeDetailing {
  sales: number;
  other?: number;
  selfPurchasesIncome: number;
}

// interface RevenueData {
//   revenue: number;
//   revenueDetaling: RevenueDetailing[];
// }

// interface RevenueDetailing {
//   sales: number;
//   retailAmount?: number;
//   correctSale: number;
//   otherCompensation: number;
//   transactionLog: number;
//   detailingReportSales: number;
//   detailingReportReturn: number;
//   selfPurchasesRevenue: number;
// }

// interface DirectExpensesData {
//   directExpensesSum: number;
//   directExpensesDetail: DirectExpensesDetail[];
// }

interface DirectExpensesDetail {
  expensesWb: number;
  sales: number;
  directExpenseSaleDetail: DirectExpenseSaleDetail;
  selfPurchases: SelfPurchasesCostDetail;
  sellerPayoutAmount: number;
  selfPurchaseCost: number;
  costPriceSum: number;
  costPrice: CostPriceDetail;
}

export interface DirectExpenseSaleDetail {
  commissionPercent: number;
  acquiringFee: number;
  logisticsTotal: number;
  logisticReport?: LogisticReport[];
  paidStorage?: number;
  paidAcceptances?: number;
  retention?: number;
  subscriptionJam?: number;
  promotionWb?: number;
  wbMedia?: number;
  detentionFines?: number;
  correctSale?: number;
  otherCompensationFromWb?: number;
  wbRewardAdjustment?: number;
  loyaltyPointsDeduction?: number;
}

export interface SelfPurchasesCostDetail {
  selfPurchasesCost: number;
  selfPurchasesDetail: {
    costPriceSP: number;
    logisticsSP: number;
    acquiringSP: number;
    commissionSP: number;
  };
}

export interface CostPriceDetail {
  costPriceSales: number;
  costPriceCompensationSum: number;
  costPriceCompensation: CostPriceCompensation;
}

export interface CostPriceCompensation {
  compensationForDefectCostPrice: number;
  compensationForLostGoodsCostPrice: number;
  compensationForReplacedGoodsCostPrice: number;
  compensationForDamageCostPrice: number;
  voluntaryReturnCompensationCostPrice: number;
  selfBuyoutCostPrice: number;
}
/* ---------------------------- Остальные вспомогательные типы ---------------------------- */

export interface SelfPurchase {
  guid: string;
  srId?: string;
  category?: string | null;
  articleWb?: number | null;
  sellersArticle?: string | null;
  size?: string | null;
  barcode?: string | null;
  saleDt?: string | null;
  reportDate: string;
  logisticWb?: number | null;
  priceBeforeSPP?: number | null;
  priceWithSPP?: number | null;
  toTransfer?: number | null;
  acquiring?: number | null;
  costPrice?: number | null;
  commissionWb?: number | null;
}

/* ---------------------------- Отчётность Wildberries ---------------------------- */
export interface Check {
  WeekStartDate: string;
  WeekEndDate: string;
  RetailPrice?: number | null;
  RetailAmount?: number | null;
  ToTransfer?: number | null;
  LogisticWb?: number | null;
  Penalties?: number | null;
  CorrectionOfWbRemuneration?: number | null;
  Retention?: number | null;
  PaidStorage?: number | null;
}

export interface WbBackendWeeklyReport {
  guid: string;
  weekStartDate: string;
  weekEndDate: string;
  retailPrice: number | null;
  retailAmount: number | null;
  toTransfer: number | null;
  logisticWb: number | null;
  penalties: number | null;
  correctionOfWbRemuneration: number | null;
  retention: number | null;
  paidStorage: number | null;
}

export interface WbUserWeeklyReport {
  guid: string;
  weekStartDate: string;
  weekEndDate: string;
  retailPrice: number;
  retailAmount: number;
  toTransfer: number;
  logisticWb: number;
  penalties: number;
  correctionOfWbRemuneration: number;
  retention: number;
  paidStorage: number;
}

export interface SalesReport {
  guid: string;
  realizationReportId?: number;
  createDt?: string;
  rrdId?: number;
  giId?: number;
  fixTariffDateFrom?: string;
  fixTariffDateTo?: string;
  subjectName?: string;
  nmId?: number;
  brandName?: string;
  saName?: string;
  tsName?: string;
  barcode?: string;
  docTypeName?: string;
  quantity?: number;
  retailPrice?: number;
  retailAmount?: number;
  salePercent?: number;
  commissionPercent?: number;
  supplierOperName?: string;
  orderDt?: string;
  saleDt?: string;
  rrDt?: string;
  shkId?: number;
  retailPriceWithDiscRub?: number;
  deliveryAmount?: number;
  returnAmount?: number;
  deliveryRub?: number;
  ppvzSppPrc?: number;
  ppvzKvwPrcBase?: number;
  ppvzKvwPrc?: number;
  ppvzSalesCommission?: number;
  ppvzForPay?: number;
  ppvzReward?: number;
  acquiringFee?: number;
  acquiringPercent?: number;
  paymentProcessing?: string;
  ppvzVw?: number;
  ppvzVwNds?: number;
  bonusTypeName?: string;
  penalty?: number;
  storageFee?: number;
  deduction?: number;
  acceptance?: number;
  assemblyId?: number;
  srId?: string;
  reportType?: number;
  cashbackAmount?: number;
  companyId?: string;
}
//----------------ABC---------------------
export interface ABCItem {
  retailPriceSumm: number;
  revenueSales: number;
  marginBeforeAdvertising: number;
  categoryRevenue: string;
  categoryMargin: string;
  costPrice: number;
  barcode: string;
  wbArticle: string;
  brandName: string;
  allCategories: string;
  supplierCode: string | null;
  size: string;
  revenuePercentage: number;
  deliveryRub: number;
  ppvzForPay: number;
  acquiringFee: number;
  paidStorage: number;
  paidAcceptances: number;
  directСosts: number;
  successfulSales: number;
  retailPrice: number;
  retailAmount: number;
  logistics: number;
  salePercent: number;
  grossMargin: number;
  supplierOperationName: string;
  deliveryAmount: number;
  returnAmount: number;
  compannyId: string;
  marginPercentage: number;
  accumulatedInterest: number;
  externalAdvertising: number;
  internalAdvertising: number | null;
  ddrRetail: number;
  marginAfterAdvertising: number;
  marginPercentageAfterAdvertising: number;
  tax: number;
  kpiManager: number;
  finalMargin: number;
  categoryFinalMargin: string;
  marginPercentageAdvertising: number;
  numberSalesWithReturns: number;
}
export interface Abc {
  barcode: string;
  wbArticle?: string | null;
  brandName?: string | null;
  productType?: string | null;
  sellersArticle?: string | null;
  size?: string | null;
  categoryRevenue?: string | null;
  successfulSales?: number | null;
  averageRetailPrice?: number | null;
  retailPriceSum?: number | null;
  percentageTotalRevenue?: number | null;
  commissionWb?: number | null;
  commissionWbPercent?: number | null;
  acquiringFee?: number | null;
  percentageBankCommissionAmount?: number | null;
  acquiringShareRevenue?: number | null;
  logistics?: number | null;
  logisticsShareRevenue?: number | null;
  paidStorage?: number | null;
  paidStorageShareRevenue?: number | null;
  paidAcceptances?: number | null;
  paidAcceptancesShareRevenue?: number | null;
  costPrice?: number | null;
  costPriceShareRevenue?: number | null;
  directCosts?: number | null;
  marginBeforeAdvertising?: number | null;
  marginality?: number | null;
  marginPercentage?: number | null;
  externalAdvertising?: number | null;
  internalAdvertising?: number | null;
  drrRetail: number;
  drrClient?: number | null;
  chargeReview?: number | null;
  marginAfterAdvertising?: number | null;
  marginalityAfterAdvertising?: number | null;
  nds?: number | null;
  tax?: number | null;
  marginAfterTaxes?: number | null;
  marginalityAfterTaxes?: number | null;
  kpiManager?: number | null;
  finalMarginNds?: number | null;
  marginalityFinalNds?: number | null;
  finalMarginWithoutNds?: number | null;
  marginalityFinaWithoutlNds?: number | null;
  finalMargin?: number | null;
  marginalityFinalMargin?: number | null;
  numberSalesWithReturns?: number | null;
  revenueSales?: number | null;
  shareRetailAmount?: number | null;
  shareSalesSuccessfulSales?: number | null;
  markupTopCheck?: number | null;
  retailAmount?: number | null;
  categoryMargin?: string | null;
  grossMargin?: number | null;
  categoryFinalMargin?: string | null;
  marginPercentageAfterAdvertising?: number | null;
  marginPercentageAdvertising?: number | null;
  advertisingPercentage?: number | null;
  accumulatedInterestAfterAd?: number | null;
}

export interface ABCGeneralTotals {
  GeneralRetailPrice: number;
  GeneralRetailAmount: number;
  GeneralSuccessfulSales: number;
  GeneralLogistic: number;
  GeneralCommissionPercent: number;
  GeneralAcquiring: number;
  GeneralPaidStorage: number;
  GeneralMarginBeforeAdvertising: number;
}

export interface ABCBackendGeneralTotals {
  generalRetailPrice?: number | null;
  generalRetailAmount?: number | null;
  generalSuccessfulSales?: number | null;
  generalLogistic?: number | null;
  generalCommissionPercent?: number | null;
  generalAcquiring?: number | null;
  generalPaidStorage?: number | null;
  generalMarginBeforeAdvertising?: number | null;
}

export interface ABCBackendReportResult {
  items?: Abc[] | null;
  totals?: ABCBackendGeneralTotals | null;
}

export interface ABCReportResult {
  Items: Abc[] | null;
  Totals: ABCGeneralTotals | null;
}

export interface StrictFiltersABC {
  tax?: string;
  kpiManager?: string;
  isUnit?: boolean;
  source?: ABCReportSource;
  companyId?: string;
}

export interface FiltersABC {
  tax: string | null;
  kpiManager: string | null;
  reportType: "Article" | "Barcode" | "ProductType";
  isUnit?: boolean;
  source?: ABCReportSource;
}

export type ABCReportSource = "wildberries" | "ozon";
export type ABCReportType = "Article" | "Barcode" | "ProductType";

export type OzonAbcReportResult = {
  reportStart: string;
  reportEnd: string;
  reports: OzonAbcReport[];
};

export type OzonAbcReport = {
  sku: number;
  itemName: string;
  netSales: number;
  netCommission: number;
  netQuantity: number;
  services: OzonAbcService[];
};

export type OzonAbcService = {
  serviceName: string;
  totalPrice: number;
};

export type OzonIncomeStatementGroup = {
  periodStart?: string;
  PeriodStart?: string;
  periodEnd?: string;
  PeriodEnd?: string;
  report?: OzonIncomeStatement;
  Report?: OzonIncomeStatement;
};

export type OzonIncomeStatement = {
  revenueRows?: OzonIncomeStatementReportRow[];
  RevenueRows?: OzonIncomeStatementReportRow[];
  directExpenseRows?: OzonIncomeStatementReportRow[];
  DirectExpenseRows?: OzonIncomeStatementReportRow[];
  marketplaceServiceGroups?: OzonIncomeStatementServiceGroup[];
  MarketplaceServiceGroups?: OzonIncomeStatementServiceGroup[];
  checks?: OzonIncomeStatementCheck[];
  Checks?: OzonIncomeStatementCheck[];
  priceBeforeDiscounts?: number;
  PriceBeforeDiscounts?: number;
  actualSales?: number;
  ActualSales?: number;
  marketplaceDiscounts?: number;
  MarketplaceDiscounts?: number;
  sellerAccrualIncome?: number;
  SellerAccrualIncome?: number;
  ozonCommission?: number;
  OzonCommission?: number;
  marketplaceServicesTotal?: number;
  MarketplaceServicesTotal?: number;
  directExpensesTotal?: number;
  DirectExpensesTotal?: number;
  sales: number;
  Sales?: number;
  salesCommission: number;
  SalesCommission?: number;
  returns: number;
  Returns?: number;
  returnsCommission: number;
  ReturnsCommission?: number;
  returnedAmounts: number;
  ReturnedAmounts?: number;
  quantityOrdered: number;
  QuantityOrdered?: number;
  quantityReturned: number;
  QuantityReturned?: number;
  quantityAccrualsSales: number;
  QuantityAccrualsSales?: number;
  quantityAccrualsReturns: number;
  QuantityAccrualsReturns?: number;
  saledAmount: number;
  SaledAmount?: number;
  salesBonuses: number;
  SalesBonuses?: number;
  returnBonuses: number;
  ReturnBonuses?: number;
  salesStandartFee: number;
  SalesStandartFee?: number;
  returnsStandartFee: number;
  ReturnsStandartFee?: number;
  costPriceTransactions: number;
  CostPriceTransactions?: number;
  costPriceRealization: number;
  CostPriceRealization?: number;
  operationTotalsByType: OzonIncomeStatementOperation[];
  OperationTotalsByType?: OzonIncomeStatementOperation[];
  serviceTotalsByType: OzonIncomeStatementService[];
  ServiceTotalsByType?: OzonIncomeStatementService[];
};

export type OzonIncomeStatementOperation = {
  operationTypeName: string | null;
  OperationTypeName?: string | null;
  operationType: string | null;
  OperationType?: string | null;
  totalAmount: number;
  TotalAmount?: number;
};

export type OzonIncomeStatementService = {
  serviceTypeName: string | null;
  ServiceTypeName?: string | null;
  totalAmount: number;
  TotalAmount?: number;
};

export type OzonIncomeStatementReportRow = {
  code?: string;
  Code?: string;
  name?: string;
  Name?: string;
  section?: string;
  Section?: string;
  groupName?: string | null;
  GroupName?: string | null;
  sortOrder?: number;
  SortOrder?: number;
  level?: number;
  Level?: number;
  isTotal?: boolean;
  IsTotal?: boolean;
  rawAmount?: number;
  RawAmount?: number;
  amount?: number;
  Amount?: number;
  percentOfRevenue?: number;
  PercentOfRevenue?: number;
};

export type OzonIncomeStatementServiceGroup = {
  name?: string;
  Name?: string;
  sortOrder?: number;
  SortOrder?: number;
  amount?: number;
  Amount?: number;
  percentOfRevenue?: number;
  PercentOfRevenue?: number;
  rows?: OzonIncomeStatementReportRow[];
  Rows?: OzonIncomeStatementReportRow[];
};

export type OzonIncomeStatementCheck = {
  code?: string;
  Code?: string;
  name?: string;
  Name?: string;
  amount?: number;
  Amount?: number;
  expectedAmount?: number | null;
  ExpectedAmount?: number | null;
  difference?: number | null;
  Difference?: number | null;
  isMatched?: boolean | null;
  IsMatched?: boolean | null;
};
export interface OperationalDetail {
  name: string;
  amount: number;
}

export interface OperationalPayment {
  paymentDate: string;
  paymentAmount: number;
}

export interface OperationalArticle {
  id: string;
  name: string;
  result: OperationalPayment[];
}

export interface OperationalCategory {
  categoryName: string;
  articles: OperationalArticle[];
}

export type PaymentType = "Income" | "Expense";

export interface Payment {
  id: string;
  title: string;
  amount: number;
  type: PaymentType;
  date: string;
  paymentDate: string;
  contractors: string;
  createdAt: string;
  isDeleted: boolean;
  account: string;
}
