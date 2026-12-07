import { createHmac, timingSafeEqual } from "crypto";
import { AppError } from "@/lib/errors";
import type {
  GatewayOrder,
  GatewayRefund,
  PaymentGateway,
} from "@/modules/payments/payment-gateway";

function getCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new AppError("PAYMENT_GATEWAY_NOT_CONFIGURED", 500);
  }

  return { keyId, keySecret };
}

function getAuthHeader() {
  const { keyId, keySecret } = getCredentials();

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  return `Basic ${auth}`;
}

export class RazorpayGateway implements PaymentGateway {
  async createOrder(input: {
    amountPaise: number;
    currency: string;
    receipt?: string;
    notes?: Record<string, string>;
  }): Promise<GatewayOrder> {
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: getAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: input.currency,
        receipt: input.receipt,
        notes: input.notes ?? {},
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new AppError("PAYMENT_ORDER_CREATION_FAILED", 502, data);
    }

    return {
      orderId: data.id,
      amountPaise: data.amount,
      currency: data.currency,
    };
  }

  async verifySignature(input: {
    orderId: string;
    paymentId: string;
    signature: string;
  }): Promise<boolean> {
    const { keySecret } = getCredentials();

    const expected = createHmac("sha256", keySecret)
      .update(`${input.orderId}|${input.paymentId}`)
      .digest("hex");

    try {
      return timingSafeEqual(
        Buffer.from(expected),
        Buffer.from(input.signature)
      );
    } catch {
      return false;
    }
  }

  async refundPayment(input: {
    gatewayPaymentId: string;
    amountPaise: number;
  }): Promise<GatewayRefund> {
    const response = await fetch(
      `https://api.razorpay.com/v1/payments/${input.gatewayPaymentId}/refund`,
      {
        method: "POST",
        headers: {
          Authorization: getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: input.amountPaise,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new AppError("PAYMENT_REFUND_FAILED", 502, data);
    }

    return {
      refundId: data.id,
    };
  }
}