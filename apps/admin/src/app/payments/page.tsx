"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";
import { classifyPaymentStatus, summarizePayments } from "@/lib/payment-summary";

type PaymentRow = {
  id: string;
  paymentNumber: string;
  purpose: string;
  method: string;
  status: string;
  amount: string | number;
  currency?: string;
  note?: string | null;
  paidAt?: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string | null;
    phone: string;
  } | null;
  request?: {
    id: string;
    reference: string;
    customerName: string;
    customerPhone: string;
    service?: { name?: string | null } | null;
  } | null;
  estimate?: {
    id: string;
    estimateNumber: string;
  } | null;
};

const PAYMENT_FILTERS = [
  "ALL",
  "PAID",
  "INITIATED",
  "FAILED",
  "REFUNDED",
] as const;

function getPaymentBadge(rawStatus?: string | null) {
  const bucket = classifyPaymentStatus(rawStatus);
  const label = (rawStatus ?? "INITIATED").toUpperCase();
  if (bucket === "PAID") {
    return {
      label,
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }
  if (bucket === "REFUNDED") {
    return {
      label,
      className: "border-purple-200 bg-purple-50 text-purple-700",
    };
  }
  if (bucket === "FAILED") {
    return {
      label,
      className: "border-red-200 bg-red-50 text-red-700",
    };
  }
  return {
    label,
    className: "border-amber-200 bg-amber-50 text-amber-800",
  };
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [bucketFilter, setBucketFilter] =
    useState<(typeof PAYMENT_FILTERS)[number]>("ALL");
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminOpsRequest<PaymentRow[]>(
        "/api/v1/admin/payments"
      );
      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load payments"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const summary = useMemo(() => summarizePayments(payments), [payments]);

  const pendingCashRequests = useMemo(
    () =>
      payments.filter(
        (p) =>
          p.method?.toUpperCase() === "CASH" &&
          classifyPaymentStatus(p.status) === "INITIATED"
      ),
    [payments]
  );

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (
        bucketFilter !== "ALL" &&
        classifyPaymentStatus(p.status) !== bucketFilter
      ) {
        return false;
      }
      if (!q) return true;

      const payNo = (p.paymentNumber || p.id).toLowerCase();
      const custName = (
        p.user?.name ||
        p.request?.customerName ||
        ""
      ).toLowerCase();
      const custPhone = (
        p.user?.phone ||
        p.request?.customerPhone ||
        ""
      ).toLowerCase();
      const reqRef = (p.request?.reference || "").toLowerCase();
      const estNo = (p.estimate?.estimateNumber || "").toLowerCase();
      const note = (p.note || "").toLowerCase();

      return (
        payNo.includes(q) ||
        custName.includes(q) ||
        custPhone.includes(q) ||
        reqRef.includes(q) ||
        estNo.includes(q) ||
        note.includes(q)
      );
    });
  }, [payments, bucketFilter, search]);

  async function runPaymentAction(id: string, endpoint: "mark-paid" | "cancel") {
    setActionId(id);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/payments/${id}/${endpoint}`, {
        method: "POST",
      });
      setMessage(
        endpoint === "mark-paid"
          ? "Payment marked as paid and invoice generated."
          : "Payment cancelled."
      );
      await loadPayments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update payment"
      );
    } finally {
      setActionId(null);
    }
  }

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Payments</h1>
          <p className="mt-1 text-sm text-gray-600">
            Monitor confirmed collections separately from initiated, failed, and refunded transactions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={bucketFilter}
            onChange={(e) =>
              setBucketFilter(
                e.target.value as (typeof PAYMENT_FILTERS)[number]
              )
            }
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            {PAYMENT_FILTERS.map((f) => (
              <option key={f} value={f}>
                {f === "ALL" ? "All Statuses" : f}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Search payment, customer, request..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />

          <button
            type="button"
            onClick={loadPayments}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs font-medium text-emerald-800">
            Confirmed Paid
          </p>
          <p className="mt-1 text-xl font-semibold text-emerald-900">
            ₹{summary.paidAmount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            {summary.paidCount} paid
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <p className="text-xs font-medium text-amber-800">
            Initiated / Pending
          </p>
          <p className="mt-1 text-xl font-semibold text-amber-900">
            ₹{summary.initiatedAmount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-amber-700">
            {summary.initiatedCount} pending
          </p>
        </div>

        <div className="rounded-2xl border border-red-200 bg-red-50/40 p-4">
          <p className="text-xs font-medium text-red-800">
            Failed / Cancelled
          </p>
          <p className="mt-1 text-xl font-semibold text-red-900">
            ₹{summary.failedAmount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-red-700">
            {summary.failedCount} failed/cancelled
          </p>
        </div>

        <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4">
          <p className="text-xs font-medium text-purple-800">Refunded</p>
          <p className="mt-1 text-xl font-semibold text-purple-900">
            ₹{summary.refundedAmount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-purple-700">
            {summary.refundedCount} refunded
          </p>
        </div>
      </div>

      {/* Pending Cash / Offline Requests Queue */}
      {pendingCashRequests.length > 0 ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-amber-950">
                Pending Cash / Offline Requests ({pendingCashRequests.length})
              </h2>
              <p className="text-xs text-amber-800">
                Verify physical cash or offline receipt before marking paid.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {pendingCashRequests.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    <span className="font-mono">{p.paymentNumber}</span> · ₹
                    {Number(p.amount || 0).toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-600">
                    {p.user?.name || p.request?.customerName || "Customer"}
                    {p.request?.reference ? ` · Ref: ${p.request.reference}` : ""}
                    {p.note ? ` · ${p.note}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/payments/${p.id}`}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Inspect
                  </Link>
                  <button
                    type="button"
                    disabled={actionId === p.id}
                    onClick={() => runPaymentAction(p.id, "mark-paid")}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {actionId === p.id ? "Updating..." : "Confirm Cash Paid"}
                  </button>
                  <button
                    type="button"
                    disabled={actionId === p.id}
                    onClick={() => runPaymentAction(p.id, "cancel")}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-gray-600">Loading payments...</p>
      ) : filteredPayments.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No payments found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Method & Purpose</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((p) => {
                const bucket = classifyPaymentStatus(p.status);
                const badge = getPaymentBadge(p.status);
                const customerLabel =
                  p.user?.name?.trim() ||
                  p.request?.customerName?.trim() ||
                  p.user?.phone ||
                  p.request?.customerPhone ||
                  "-";
                const phoneLabel =
                  p.user?.phone || p.request?.customerPhone || "";

                return (
                  <tr key={p.id} className="border-t border-gray-200">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-gray-900">
                        {p.paymentNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {new Date(p.paidAt ?? p.createdAt).toLocaleDateString()}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">
                        {customerLabel}
                      </p>
                      {phoneLabel ? (
                        <p className="text-xs text-gray-500">{phoneLabel}</p>
                      ) : null}
                    </td>

                    <td className="px-4 py-3 text-xs">
                      <p className="font-mono text-gray-800">
                        {p.request?.reference || "-"}
                      </p>
                      {p.estimate?.estimateNumber ? (
                        <p className="font-mono text-gray-500">
                          {p.estimate.estimateNumber}
                        </p>
                      ) : null}
                    </td>

                    <td className="px-4 py-3 text-xs text-gray-700">
                      <p className="font-medium">{p.method}</p>
                      <p className="text-gray-500">{p.purpose}</p>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>

                    <td
                      className={`px-4 py-3 text-right font-semibold ${
                        bucket === "PAID"
                          ? "text-emerald-700"
                          : "text-gray-900"
                      }`}
                    >
                      ₹{Number(p.amount || 0).toFixed(2)}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 text-xs">
                        <Link
                          href={`/payments/${p.id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          View
                        </Link>
                        {bucket === "INITIATED" ? (
                          <>
                            <button
                              type="button"
                              disabled={actionId === p.id}
                              onClick={() => runPaymentAction(p.id, "mark-paid")}
                              className="font-medium text-emerald-700 hover:underline disabled:opacity-50"
                            >
                              Mark Paid
                            </button>
                            <button
                              type="button"
                              disabled={actionId === p.id}
                              onClick={() => runPaymentAction(p.id, "cancel")}
                              className="text-red-600 hover:underline disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
