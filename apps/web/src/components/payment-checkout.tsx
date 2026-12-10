"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";

type PaymentCheckoutProps = {
  paymentNumber: string;
  amount: string;
  currency: string;
  gatewayOrderId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
};

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export function PaymentCheckout({
  paymentNumber,
  amount,
  currency,
  gatewayOrderId,
  customerName,
  customerPhone,
  customerEmail,
}: PaymentCheckoutProps) {
  const router = useRouter();
  const [orderId, setOrderId] = useState<string | null>(gatewayOrderId);
  const [loading, setLoading] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);
  const [error, setError] = useState("");

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  function amountInPaise() {
    return Math.round(Number(amount) * 100);
  }

  async function ensureGatewayOrder(): Promise<string> {
    if (orderId) {
      return orderId;
    }

    const res = await fetch(
      `${apiUrl}/api/v1/payments/razorpay/order`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ paymentNumber }),
      }
    );

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.success) {
      throw new Error(
        json?.error?.message ?? "Unable to initialize payment gateway order"
      );
    }

    const createdOrderId: string | undefined =
      json.data?.gatewayOrderId ??
      json.data?.orderId ??
      json.data?.order?.id ??
      json.gatewayOrderId ??
      json.orderId;

    if (!createdOrderId) {
      throw new Error("Payment gateway order not found");
    }

    setOrderId(createdOrderId);
    return createdOrderId;
  }

  async function openCheckout() {
    if (!keyId) {
      setError("Payment gateway key is not configured");
      return;
    }

    if (!window.Razorpay || !scriptReady) {
      setError("Payment system is still loading. Try again.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const activeOrderId = await ensureGatewayOrder();

      const options = {
        key: keyId,
        amount: amountInPaise(),
        currency,
        name: "1nest",
        description: `Payment ${paymentNumber}`,
        order_id: activeOrderId,
        prefill: {
          name: customerName,
          contact: customerPhone,
          email: customerEmail,
        },
        theme: {
          color: "#4f46e5",
        },
        handler: async function (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) {
          try {
            const verifyResponse = await fetch(
              `${apiUrl}/api/v1/payments/razorpay/verify`,
              {
                method: "POST",
                credentials: "include",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  paymentNumber,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                }),
              }
            );

            const json = await verifyResponse.json();

            if (!json.success) {
              throw new Error(
                json.error?.message ?? "Payment verification failed"
              );
            }

            router.push("/dashboard/payments");
            router.refresh();
          } catch (err) {
            setLoading(false);
            setError(
              err instanceof Error ? err.message : "Payment verification failed"
            );
          }
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", function (response: any) {
        setLoading(false);
        setError(response?.error?.description ?? "Payment failed");
      });

      rzp.open();
    } catch (err) {
      setLoading(false);
      setError(
        err instanceof Error
          ? err.message
          : "Payment gateway order not found"
      );
    }
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <button
        type="button"
        onClick={openCheckout}
        disabled={loading}
        className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 font-semibold text-white hover:opacity-95 disabled:opacity-60"
      >
        {loading ? "Opening Checkout..." : "Pay Securely"}
      </button>
    </>
  );
}