import { apiRequest } from "@/lib/api";
import type {
  CustomerEstimateItem,
  CustomerPaymentItem,
  CustomerRequestItem,
  PayableItem,
} from "@/lib/payment-types";

export async function fetchCustomerPayments(token: string) {
  return apiRequest<CustomerPaymentItem[]>("/api/v1/customer/payments", {
    token,
  });
}

export async function fetchCustomerRequests(token: string) {
  return apiRequest<CustomerRequestItem[]>("/api/v1/customer/requests", {
    token,
  });
}

export async function fetchCustomerEstimates(token: string) {
  return apiRequest<CustomerEstimateItem[]>("/api/v1/customer/estimates", {
    token,
  });
}

export async function createCustomerPayment(
  token: string,
  input: {
    sourceType:
      | "REQUEST_INSPECTION"
      | "REQUEST_BOOKING"
      | "ESTIMATE";
    sourceId: string;
  }
) {
  return apiRequest<CustomerPaymentItem>(
    "/api/v1/customer/payments/create",
    {
      method: "POST",
      token,
      body: input,
    }
  );
}

export async function verifyCustomerPayment(
  token: string,
  input: {
    paymentNumber: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }
) {
  return apiRequest<CustomerPaymentItem>(
    "/api/v1/payments/razorpay/verify",
    {
      method: "POST",
      token,
      body: input,
    }
  );
}

export function hasSuccessfulPayment(
  payments: CustomerPaymentItem[],
  filter: {
    purpose: string;
    requestId?: string;
    estimateId?: string;
  }
) {
  return payments.some((payment) => {
    if (payment.status !== "SUCCESS") return false;
    if (payment.purpose !== filter.purpose) return false;

    if (filter.requestId && payment.requestId !== filter.requestId) {
      return false;
    }

    if (filter.estimateId && payment.estimateId !== filter.estimateId) {
      return false;
    }

    return true;
  });
}

export function buildPayables(input: {
  requests: CustomerRequestItem[];
  estimates: CustomerEstimateItem[];
  payments: CustomerPaymentItem[];
}): PayableItem[] {
  const payables: PayableItem[] = [];

  for (const request of input.requests) {
    if (
      request.service.visitFee &&
      Number(request.service.visitFee) > 0 &&
      !hasSuccessfulPayment(input.payments, {
        purpose: "INSPECTION",
        requestId: request.id,
      })
    ) {
      payables.push({
        key: `inspection-${request.id}`,
        title: `Inspection Fee — ${request.service.name}`,
        subtitle: `Request ${request.reference}`,
        amount: request.service.visitFee,
        sourceType: "REQUEST_INSPECTION",
        sourceId: request.id,
      });
    }

    if (
      request.service.basePrice &&
      Number(request.service.basePrice) > 0 &&
      !hasSuccessfulPayment(input.payments, {
        purpose: "BOOKING",
        requestId: request.id,
      })
    ) {
      payables.push({
        key: `booking-${request.id}`,
        title: `Booking Payment — ${request.service.name}`,
        subtitle: `Request ${request.reference}`,
        amount: request.service.basePrice,
        sourceType: "REQUEST_BOOKING",
        sourceId: request.id,
      });
    }
  }

  for (const estimate of input.estimates) {
    if (
      estimate.status === "APPROVED" &&
      !hasSuccessfulPayment(input.payments, {
        purpose: "ESTIMATE",
        estimateId: estimate.id,
      })
    ) {
      payables.push({
        key: `estimate-${estimate.id}`,
        title: `Estimate Payment — ${estimate.request.service.name}`,
        subtitle: `Estimate ${estimate.estimateNumber}`,
        amount: estimate.totalAmount,
        sourceType: "ESTIMATE",
        sourceId: estimate.id,
      });
    }
  }

  return payables;
}

export function amountToPaise(amount: string): number {
  return Math.round(Number(amount) * 100);
}