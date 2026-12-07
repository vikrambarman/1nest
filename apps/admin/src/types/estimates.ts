export type EstimateStatus =
  | "DRAFT"
  | "SENT"
  | "APPROVED"
  | "REJECTED"
  | "EXPIRED"
  | "CANCELLED";

export type EstimateItemType =
  | "MATERIAL"
  | "LABOR"
  | "SERVICE"
  | "ADJUSTMENT";

export interface EstimateItem {
  id: string;
  name: string;
  description: string | null;
  type: EstimateItemType;
  quantity: string;
  unitPrice: string;
  amount: string;
  sortOrder: number;
}

export interface AdminEstimate {
  id: string;
  estimateNumber: string;
  requestId: string;
  status: EstimateStatus;
  currency: string;
  subtotal: string;
  discountAmount: string;
  taxRate: string;
  taxAmount: string;
  totalAmount: string;
  customerNote: string | null;
  adminNote: string | null;
  rejectionReason: string | null;
  validUntil: string | null;
  sentAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  createdAt: string;
  items: EstimateItem[];
  request?: {
    id: string;
    reference: string;
    customerName: string;
    customerPhone: string;
    service?: {
      name: string;
    };
  };
}