"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type CashPaymentRow = {
  id: string;
  paymentNumber: string;
  amount: string;
  status: string;
  method: string;
  note?: string | null;
  requestReference?: string | null;
};

export function CashPaymentsPanel({ rows }: { rows: CashPaymentRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  async function act(id: string, action: "mark-paid" | "cancel") {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`${apiUrl}/api/v1/admin/payments/${id}/${action}`, {
        method: "POST",
        credentials: "include",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error?.message ?? "Action failed");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  const pendingCash = rows.filter(
    (r) => r.method === "CASH" && (r.status === "PENDING" || r.status === "INITIATED")
  );

  if (pendingCash.length === 0) return null;

  return (
    <section className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <h2 className="text-sm font-semibold text-amber-950">
        Pending Cash / Offline Requests ({pendingCash.length})
      </h2>
      {error ? <p className="mt-2 text-xs text-red-700">{error}</p> : null}
      <div className="mt-3 space-y-2">
        {pendingCash.map((row) => (
          <div
            key={row.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-4 py-3"
          >
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {row.paymentNumber} · ₹{row.amount}
              </p>
              <p className="text-xs text-gray-600">
                {row.requestReference ? `Ref: ${row.requestReference} · ` : ""}
                {row.note || "Awaiting verification"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busyId === row.id}
                onClick={() => act(row.id, "mark-paid")}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                Confirm Cash Paid
              </button>
              <button
                type="button"
                disabled={busyId === row.id}
                onClick={() => act(row.id, "cancel")}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
