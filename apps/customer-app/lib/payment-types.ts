export interface CustomerRequestItem {
  id: string;
  reference: string;
  status: string;
  service: {
    id: string;
    slug: string;
    name: string;
    tier: string;
    visitFee?: string | null;
    basePrice?: string | null;
  };
}

export interface CustomerEstimateItem {
  id: string;
  estimateNumber: string;
  status: string;
  totalAmount: string;
  request: {
    id: string;
    reference: string;
    service: {
      name: string;
    };
  };
}

export interface CustomerPaymentItem {
  id: string;
  paymentNumber: string;
  requestId: string | null;
  estimateId: string | null;
  purpose: string;
  method: string;
  status: string;
  amount: string;
  currency: string;
  gatewayOrderId: string | null;
  createdAt: string;
  paidAt: string | null;
  invoice: {
    id: string;
    invoiceNumber: string;
  } | null;
  request?: {
    reference: string;
    service: {
      name: string;
    };
  } | null;
  estimate?: {
    estimateNumber: string;
  } | null;
}

export interface PayableItem {
  key: string;
  title: string;
  subtitle: string;
  amount: string;
  sourceType:
    | "REQUEST_INSPECTION"
    | "REQUEST_BOOKING"
    | "ESTIMATE";
  sourceId: string;
}