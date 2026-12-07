"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type PayNowSourceType =
  | "REQUEST_INSPECTION"
  | "REQUEST_BOOKING"
  | "ESTIMATE";

type PayNowButtonProps = {
  sourceType: PayNowSourceType;
  sourceId: string;
  label?: string;
};

export function PayNowButton({
  sourceType,
  sourceId,
  label = "Pay Now",
}: PayNowButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  async function handlePayNow() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${apiUrl}/api/v1/customer/payments/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          sourceType,
          sourceId,
        }),
      });

      const json = await response.json();

      if (!response.ok || !json.success || !json.data?.paymentNumber) {
        throw new Error(json.error?.message ?? "Unable to initiate payment");
      }

      router.push(`/pay/${json.data.paymentNumber}`);
      router.refresh();
    } catch (err) {
      setLoading(false);
      setError(
        err instanceof Error ? err.message : "Unable to initiate payment"
      );
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={handlePayNow}
        disabled={loading}
        className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {loading ? "Creating Order..." : label}
      </button>

      {error ? (
        <p className="mt-1.5 text-xs text-red-600">{error}</p>
      ) : null}
    </div>
  );
}