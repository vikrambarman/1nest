export type PaymentRecordLike = {
  id?: string;
  amount: string | number;
  status?: string | null;
};

export type PaymentBucket = "PAID" | "INITIATED" | "FAILED" | "REFUNDED";

export function classifyPaymentStatus(rawStatus?: string | null): PaymentBucket {
  const s = (rawStatus ?? "").trim().toUpperCase();
  if (
    s === "PAID" ||
    s === "SUCCESS" ||
    s === "SUCCEEDED" ||
    s === "COMPLETED" ||
    s === "CAPTURED"
  ) {
    return "PAID";
  }
  if (s === "REFUNDED" || s === "PARTIALLY_REFUNDED") {
    return "REFUNDED";
  }
  if (
    s === "FAILED" ||
    s === "CANCELLED" ||
    s === "CANCELED" ||
    s === "EXPIRED"
  ) {
    return "FAILED";
  }
  return "INITIATED";
}

export function summarizePayments(payments: PaymentRecordLike[] = []) {
  return payments.reduce(
    (acc, p) => {
      const amt = Number(p.amount || 0);
      if (!Number.isFinite(amt)) return acc;

      const bucket = classifyPaymentStatus(p.status);
      if (bucket === "PAID") {
        acc.paidAmount += amt;
        acc.paidCount += 1;
      } else if (bucket === "INITIATED") {
        acc.initiatedAmount += amt;
        acc.initiatedCount += 1;
      } else if (bucket === "FAILED") {
        acc.failedAmount += amt;
        acc.failedCount += 1;
      } else if (bucket === "REFUNDED") {
        acc.refundedAmount += amt;
        acc.refundedCount += 1;
      }
      return acc;
    },
    {
      paidAmount: 0,
      paidCount: 0,
      initiatedAmount: 0,
      initiatedCount: 0,
      failedAmount: 0,
      failedCount: 0,
      refundedAmount: 0,
      refundedCount: 0,
    }
  );
}