import RazorpayCheckout from "react-native-razorpay";

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export async function openRazorpayCheckout(input: {
  keyId: string;
  amountPaise: number;
  currency: string;
  orderId: string;
  description: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
}): Promise<RazorpaySuccessResponse> {
  const options = {
    key: input.keyId,
    amount: input.amountPaise,
    currency: input.currency,
    name: "1nest",
    description: input.description,
    order_id: input.orderId,
    prefill: {
      name: input.customerName,
      contact: input.customerPhone,
      email: input.customerEmail ?? "",
    },
    theme: {
      color: "#4f46e5",
    },
  };

  const response = await RazorpayCheckout.open(options);

  return response as RazorpaySuccessResponse;
}