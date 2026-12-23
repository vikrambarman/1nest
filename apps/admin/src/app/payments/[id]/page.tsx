"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { adminOpsRequest } from "@/lib/ops-api";
import { classifyPaymentStatus } from "@/lib/payment-summary";

type PaymentRefundRow = {
  id: string;
  amount: string | number;
  status: string;
  reason?: string | null;
  createdAt: string;
};

type PaymentDetail = {
  id: string;
  paymentNumber: string;
  purpose: string;
  method: string;
  status: string;
  amount: string | number;
  currency: string;
  gatewayProvider?: string | null;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  failedReason?: string | null;
  note?: string | null;
  collectionProofUrl?: string | null;
  paidAt?: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string | null;
    phone: string;
    email?: string | null;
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
    totalAmount: string | number;
  } | null;
  refunds?: PaymentRefundRow[];
};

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

export default function AdminPaymentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const [payment, setPayment] = useState<PaymentDetail | null>(null);
  const [verificationNote, setVerificationNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const data = await adminOpsRequest<PaymentDetail>(
        `/api/v1/admin/payments/${encodeURIComponent(id)}`
      );
      setPayment(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load payment details"
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleAction(endpoint: "mark-paid" | "cancel") {
    setActing(true);
    setError("");
    setMessage("");
    try {
      const trimmedNote = verificationNote.trim();
      await adminOpsRequest(
        `/api/v1/admin/payments/${encodeURIComponent(id)}/${endpoint}`,
        {
          method: "POST",
          ...(trimmedNote
            ? { body: JSON.stringify({ note: trimmedNote }) }
            : {}),
        }
      );
      setVerificationNote("");
      setMessage(
        endpoint === "mark-paid"
          ? "Payment marked as paid."
          : "Payment cancelled."
      );
      await loadDetail();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update payment"
      );
    } finally {
      setActing(false);
    }
  }

  const badge = getPaymentBadge(payment?.status);
  const bucket = classifyPaymentStatus(payment?.status);
  const isActionable =
    bucket === "INITIATED" ||
    payment?.status?.toUpperCase() === "PENDING" ||
    payment?.status?.toUpperCase() === "INITIATED";
  const isGatewayPayment = payment?.method?.toUpperCase() === "GATEWAY";
  const refunds = Array.isArray(payment?.refunds) ? payment.refunds : [];

  const customerTitle =
    payment?.user?.name?.trim() ||
    payment?.request?.customerName?.trim() ||
    payment?.user?.phone ||
    payment?.request?.customerPhone ||
    payment?.paymentNumber ||
    "Payment Detail";

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold text-gray-900">
              {customerTitle}
            </h1>
            {payment ? (
              <>
                <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-0.5 font-mono text-xs text-gray-700">
                  {payment.paymentNumber}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                >
                  {badge.label}
                </span>
              </>
            ) : null}
          </div>
          {payment ? (
            <p className="mt-1 text-xs text-gray-500">
              Amount: ₹{Number(payment.amount || 0).toFixed(2)} ·{" "}
              {payment.method} · {payment.purpose}
            </p>
          ) : null}
        </div>

        <Link
          href="/payments"
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          ← Back to Payments
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-gray-600">Loading payment details...</p>
      ) : error && !payment ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : !payment ? null : (
        <>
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

          {/* Action Bar for Initiated/Pending Payments */}
          {isActionable ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
              <div className="min-w-[260px] flex-1 space-y-2">
                <p className="text-sm text-amber-900">
                  This payment is currently{" "}
                  <span className="font-semibold">{badge.label}</span> and not
                  counted in confirmed paid totals.
                </p>
                <input
                  type="text"
                  value={verificationNote}
                  onChange={(e) => setVerificationNote(e.target.value)}
                  placeholder="Optional cash receipt / collector note for audit..."
                  className="w-full rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs text-gray-900"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={acting}
                  onClick={() => handleAction("mark-paid")}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {acting ? "Updating..." : "Mark Paid"}
                </button>
                <button
                  type="button"
                  disabled={acting}
                  onClick={() => handleAction("cancel")}
                  className="rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Cancel Payment
                </button>
              </div>
            </div>
          ) : null}

          {/* Details Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900">
                Transaction Details
              </h2>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Amount</dt>
                  <dd className="mt-0.5 text-base font-semibold text-gray-900">
                    ₹{Number(payment.amount || 0).toFixed(2)}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Status</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {payment.status}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Method & Purpose</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {payment.method} · {payment.purpose}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Paid At</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {payment.paidAt
                      ? new Date(payment.paidAt).toLocaleString()
                      : "Not paid yet"}
                  </dd>
                </div>

                {isGatewayPayment ? (
                  <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                    <dt className="text-xs text-gray-500">Gateway Reference</dt>
                    <dd className="mt-0.5 font-mono text-xs text-gray-800">
                      Provider: {payment.gatewayProvider || "-"} · Order:{" "}
                      {payment.gatewayOrderId || "-"} · Payment:{" "}
                      {payment.gatewayPaymentId || "-"}
                    </dd>
                  </div>
                ) : (
                  <div className="rounded-xl bg-amber-50/70 p-3 sm:col-span-2">
                    <dt className="text-xs text-amber-900">
                      Offline / Cash Settlement
                    </dt>
                    <dd className="mt-0.5 text-xs text-amber-950">
                      Method: {payment.method} · No gateway order ·{" "}
                      {payment.collectionProofUrl
                        ? `Proof: ${payment.collectionProofUrl}`
                        : "Awaiting admin or collector verification"}
                    </dd>
                  </div>
                )}

                {payment.note || payment.failedReason ? (
                  <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                    <dt className="text-xs text-gray-500">
                      Notes / Failure Reason
                    </dt>
                    <dd className="mt-0.5 text-xs text-gray-800">
                      {payment.note || payment.failedReason}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900">
                Linked Entities
              </h2>
              <div className="space-y-3 text-sm">
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="mt-0.5 font-medium text-gray-900">
                    {payment.user?.name ||
                      payment.request?.customerName ||
                      "-"}
                  </p>
                  <p className="text-xs text-gray-600">
                    {payment.user?.phone ||
                      payment.request?.customerPhone ||
                      ""}
                  </p>
                  {payment.user?.id ? (
                    <Link
                      href={`/customers/${payment.user.id}`}
                      className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:underline"
                    >
                      View Customer →
                    </Link>
                  ) : null}
                </div>

                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Service Request</p>
                  {payment.request ? (
                    <>
                      <p className="mt-0.5 font-mono text-xs font-semibold text-gray-900">
                        {payment.request.reference}
                      </p>
                      <p className="text-xs text-gray-600">
                        {payment.request.service?.name ?? "Service"}
                      </p>
                      <Link
                        href={`/requests/${payment.request.id}`}
                        className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:underline"
                      >
                        View Request →
                      </Link>
                    </>
                  ) : (
                    <p className="mt-0.5 text-xs text-gray-500">-</p>
                  )}
                </div>

                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Estimate</p>
                  {payment.estimate ? (
                    <>
                      <p className="mt-0.5 font-mono text-xs font-semibold text-gray-900">
                        {payment.estimate.estimateNumber}
                      </p>
                      <Link
                        href={`/estimates/${payment.estimate.id}`}
                        className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:underline"
                      >
                        View Estimate →
                      </Link>
                    </>
                  ) : (
                    <p className="mt-0.5 text-xs text-gray-500">-</p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Refunds */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900">
              Refunds ({refunds.length})
            </h2>
            {refunds.length === 0 ? (
              <p className="mt-3 text-sm text-gray-600">
                No refunds associated with this payment.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5 text-sm">
                {refunds.map((rf) => (
                  <div
                    key={rf.id}
                    className="flex items-center justify-between rounded-xl border border-gray-100 p-3"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-gray-900">
                        REF-{rf.id.slice(-6).toUpperCase()}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {rf.reason || "Refund"} ·{" "}
                        {new Date(rf.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        ₹{Number(rf.amount || 0).toFixed(2)}
                      </p>
                      <span className="mt-1 inline-flex rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700">
                        {rf.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
