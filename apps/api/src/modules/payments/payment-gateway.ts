export interface GatewayOrder {
  orderId: string;
  amountPaise: number;
  currency: string;
}

export interface GatewayRefund {
  refundId: string;
}

export interface PaymentGateway {
  createOrder: (input: {
    amountPaise: number;
    currency: string;
    receipt?: string;
    notes?: Record<string, string>;
  }) => Promise<GatewayOrder>;

  verifySignature: (input: {
    orderId: string;
    paymentId: string;
    signature: string;
  }) => Promise<boolean>;

  refundPayment: (input: {
    gatewayPaymentId: string;
    amountPaise: number;
  }) => Promise<GatewayRefund>;
}

export function getPaymentGateway(): PaymentGateway {
  const provider = process.env.PAYMENT_PROVIDER ?? "razorpay";

  if (provider === "razorpay") {
    // Import dynamically to keep provider swappable
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { RazorpayGateway } = require("./razorpay-gateway");
    return new RazorpayGateway();
  }

  throw new Error(`Unsupported payment provider: ${provider}`);
}