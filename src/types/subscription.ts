export interface SubscriptionPlanPeriod {
  months: number;
  discountAmount: number;
  totalAmount: number;
}

export interface SubscriptionPlan {
  planCode: string;
  name: string;
  monthlyPrice: number;
  currency: string;
  periods: SubscriptionPlanPeriod[];
}

export interface SubscriptionCheckoutPayload {
  planCode: string;
  months: number;
  successUrl: string;
  failUrl: string;
}

export interface SubscriptionCheckoutResult {
  orderId?: string;
  paymentStatus?: string;
  planCode?: string;
  months?: number;
  monthlyPrice?: number;
  discountAmount?: number;
  totalAmount?: number;
  currency?: string;
  checkoutUrl: string;
}
