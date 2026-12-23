// apps/web/src/components/cash-payment-request.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type CashPaymentRequestProps = {
  paymentNumber: string;
  amount: string;
};

export function CashPaymentRequest({
  paymentNumber,
  amount,
}: CashPaymentRequestProps) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch(
        `${apiUrl}/api/v1/customer/payments/${encodeURIComponent(paymentNumber)}/request-cash`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            note: note.trim() || `Customer requested cash payment of ₹${amount}`,
          }),
        }
      );

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(
          json?.error?.message ?? "Unable to submit cash payment request"
        );
      }

      setMessage("Cash payment request recorded. Admin will verify and confirm.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit cash payment request"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-3"
    >
      <p className="text-sm font-semibold text-amber-950">
        High-value estimate? Request Cash / Offline Settlement
      </p>
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Preferred cash collection time or note (optional)"
        className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Request Cash Payment"}
      </button>
      {message ? <p className="text-xs text-emerald-800">{message}</p> : null}
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
    </form>
  );
}
