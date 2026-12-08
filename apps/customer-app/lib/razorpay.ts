import { Platform } from "react-native";

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

type RazorpayNativeCheckout = {
  open: (options: Record<string, unknown>) => Promise<RazorpaySuccessResponse>;
};

function getNativeRazorpay(): RazorpayNativeCheckout | null {
  if (Platform.OS === "web") {
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pkg = require("react-native-razorpay");
    const mod = pkg?.default ?? pkg;
    if (mod && typeof mod.open === "function") {
      return mod as RazorpayNativeCheckout;
    }
    return null;
  } catch {
    return null;
  }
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
  const checkout = getNativeRazorpay();

  if (!checkout) {
    throw new Error(
      "RAZORPAY_NATIVE_NULL: Native Razorpay module is unavailable in this build. Use a custom dev build (`npx expo run:android`) instead of Expo Go."
    );
  }

  const response = await checkout.open({
    key: input.keyId,
    amount: String(input.amountPaise),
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
  });

  return response as RazorpaySuccessResponse;
}