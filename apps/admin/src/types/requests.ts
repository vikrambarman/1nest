export type RequestStatus =
  | "NEW"
  | "CONTACTED"
  | "VISIT_SCHEDULED"
  | "VISIT_COMPLETED"
  | "ESTIMATE_SENT"
  | "ESTIMATE_APPROVED"
  | "ESTIMATE_REJECTED"
  | "WORK_IN_PROGRESS"
  | "COMPLETED"
  | "PAYMENT_PENDING"
  | "CLOSED"
  | "CANCELLED";

export interface AdminRequestListItem {
  id: string;
  reference: string;
  status: RequestStatus;
  source: string;
  customerName: string;
  customerPhone: string;
  createdAt: string;
  service: {
    id: string;
    slug: string;
    name: string;
    tier: string;
  };
}

export interface AdminRequestDetail extends AdminRequestListItem {
  customerEmail: string | null;
  customerAddress: string | null;
  preferredAt: string | null;
  notes: string | null;
  formData: Record<string, unknown> | null;
  adminNotes: string | null;
  history: {
    id: string;
    fromStatus: RequestStatus | null;
    toStatus: RequestStatus;
    note: string | null;
    createdAt: string;
  }[];
}