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
  allowCashRequest?: boolean;
};

export function PayNowButton({
  sourceType,
  sourceId,
  label = "Pay Now",
  allowCashRequest = true,
}: PayNowButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [cashLoading, setCashLoading] = useState(false);
  const [error, setError] = useState("");
  const [cashNote, setCashNote] = useState("");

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

  async function handleCashRequest() {
    setCashLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${apiUrl}/api/v1/customer/payments/cash-request`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            sourceType,
            sourceId,
            note: cashNote.trim() || "Customer requested cash/offline payment",
          }),
        }
      );

      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(
          json.error?.message ?? "Unable to submit cash payment request"
        );
      }

      setCashNote("");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit cash payment request"
      );
    } finally {
      setCashLoading(false);
    }
  }

  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePayNow}
          disabled={loading || cashLoading}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading ? "Creating Order..." : label}
        </button>

        {allowCashRequest ? (
          <button
            type="button"
            onClick={handleCashRequest}
            disabled={loading || cashLoading}
            className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            {cashLoading ? "Requesting..." : "Pay Cash / Offline"}
          </button>
        ) : null}
      </div>

      {allowCashRequest ? (
        <input
          type="text"
          value={cashNote}
          onChange={(e) => setCashNote(e.target.value)}
          placeholder="Optional note for cash collection (e.g. preferred time)"
          className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs"
        />
      ) : null}

      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
