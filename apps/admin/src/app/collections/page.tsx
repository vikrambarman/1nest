"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";
import { classifyPaymentStatus, summarizePayments } from "@/lib/payment-summary";

type CollectionPaymentRow = {
  id: string;
  paymentNumber: string;
  purpose: string;
  method: string;
  status: string;
  amount: string | number;
  currency?: string;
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
    service?: { id: string; name: string } | null;
  } | null;
  estimate?: {
    id: string;
    estimateNumber: string;
  } | null;
};

type PurposeBreakdownItem = {
  purpose: string;
  confirmedAmount: number;
  confirmedCount: number;
  totalCount: number;
};

type CollectionsPayload = {
  summary?: {
    confirmedPaidAmount: number;
    confirmedPaidCount: number;
    cashCollected: number;
    upiOrOnlineCollected: number;
    initiatedAmount: number;
    initiatedCount: number;
    failedAmount: number;
    failedCount: number;
    refundedAmount: number;
    refundedCount: number;
  };
  byPurpose?: PurposeBreakdownItem[];
  items?: CollectionPaymentRow[];
};

const BUCKET_FILTERS = [
  "ALL",
  "PAID",
  "INITIATED",
  "FAILED",
  "REFUNDED",
] as const;

const METHOD_FILTERS = ["ALL", "CASH", "UPI", "ONLINE", "CARD"] as const;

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

export default function AdminCollectionsPage() {
  const [payments, setPayments] = useState<CollectionPaymentRow[]>([]);
  const [byPurpose, setByPurpose] = useState<PurposeBreakdownItem[]>([]);
  const [bucketFilter, setBucketFilter] =
    useState<(typeof BUCKET_FILTERS)[number]>("ALL");
  const [methodFilter, setMethodFilter] =
    useState<(typeof METHOD_FILTERS)[number]>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCollections = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminOpsRequest<CollectionsPayload | CollectionPaymentRow[]>(
        "/api/v1/admin/collections"
      );

      if (Array.isArray(data)) {
        setPayments(data);
        setByPurpose([]);
      } else {
        setPayments(Array.isArray(data?.items) ? data.items : []);
        setByPurpose(Array.isArray(data?.byPurpose) ? data.byPurpose : []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load collections"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const paymentSummary = useMemo(
    () => summarizePayments(payments),
    [payments]
  );

  const methodTotals = useMemo(() => {
    let cashPaid = 0;
    let upiPaid = 0;
    for (const p of payments) {
      if (classifyPaymentStatus(p.status) !== "PAID") continue;
      const amt = Number(p.amount || 0);
      if (!Number.isFinite(amt)) continue;
      if ((p.method || "").toUpperCase() === "CASH") {
        cashPaid += amt;
      } else {
        upiPaid += amt;
      }
    }
    return { cashPaid, upiPaid };
  }, [payments]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (bucketFilter !== "ALL" && classifyPaymentStatus(p.status) !== bucketFilter) {
        return false;
      }
      if (
        methodFilter !== "ALL" &&
        (p.method || "").trim().toUpperCase() !== methodFilter
      ) {
        return false;
      }
      if (!q) return true;

      const payNo = (p.paymentNumber || p.id).toLowerCase();
      const customer = (
        p.user?.name ||
        p.request?.customerName ||
        p.user?.phone ||
        p.request?.customerPhone ||
        ""
      ).toLowerCase();
      const ref = (p.request?.reference || "").toLowerCase();
      const estNo = (p.estimate?.estimateNumber || "").toLowerCase();
      const serviceName = (p.request?.service?.name || "").toLowerCase();

      return (
        payNo.includes(q) ||
        customer.includes(q) ||
        ref.includes(q) ||
        estNo.includes(q) ||
        serviceName.includes(q)
      );
    });
  }, [payments, bucketFilter, methodFilter, search]);

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Collections</h1>
          <p className="mt-1 text-sm text-gray-600">
            Track confirmed paid collections separately from initiated, failed, and refunded amounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={bucketFilter}
            onChange={(e) =>
              setBucketFilter(e.target.value as (typeof BUCKET_FILTERS)[number])
            }
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            {BUCKET_FILTERS.map((b) => (
              <option key={b} value={b}>
                {b === "ALL" ? "All Buckets" : b}
              </option>
            ))}
          </select>

          <select
            value={methodFilter}
            onChange={(e) =>
              setMethodFilter(e.target.value as (typeof METHOD_FILTERS)[number])
            }
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            {METHOD_FILTERS.map((m) => (
              <option key={m} value={m}>
                {m === "ALL" ? "All Methods" : m}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Search payment, customer, ref..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />

          <Link
            href="/settlements"
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
          >
            Settlements →
          </Link>

          <button
            type="button"
            onClick={loadCollections}
            className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Primary KPI Cards (Strict Financial Segregation) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs font-medium text-emerald-800">
            Confirmed Paid Collection
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-emerald-900">
            ₹{paymentSummary.paidAmount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            {paymentSummary.paidCount} paid · Cash ₹
            {methodTotals.cashPaid.toFixed(2)} · UPI/Online ₹
            {methodTotals.upiPaid.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <p className="text-xs font-medium text-amber-800">
            Initiated / Unpaid (Excluded)
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-amber-900">
            ₹{paymentSummary.initiatedAmount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-amber-700">
            {paymentSummary.initiatedCount} awaiting confirmation
          </p>
        </div>

        <div className="rounded-2xl border border-red-200 bg-red-50/40 p-4">
          <p className="text-xs font-medium text-red-800">
            Failed / Cancelled (Excluded)
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-red-900">
            ₹{paymentSummary.failedAmount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-red-700">
            {paymentSummary.failedCount} unsuccessful
          </p>
        </div>

        <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4">
          <p className="text-xs font-medium text-purple-800">
            Refunded (Excluded)
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-purple-900">
            ₹{paymentSummary.refundedAmount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-purple-700">
            {paymentSummary.refundedCount} refunded
          </p>
        </div>
      </section>

      {/* Purpose Breakdown */}
      {byPurpose.length > 0 ? (
        <section className="rounded-2xl border border-gray-200 bg-white p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Confirmed Collection by Purpose
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {byPurpose.map((item) => (
              <div
                key={item.purpose}
                className="rounded-xl border border-gray-100 bg-gray-50 p-3"
              >
                <p className="text-xs font-medium text-gray-700">
                  {item.purpose}
                </p>
                <p className="mt-1 text-base font-semibold text-gray-900">
                  ₹{Number(item.confirmedAmount || 0).toFixed(2)}
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  {item.confirmedCount} paid of {item.totalCount} total
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-gray-600">Loading collections...</p>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No collection entries match the selected filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Request / Service</th>
                <th className="px-4 py-3">Method & Purpose</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((p) => {
                const bucket = classifyPaymentStatus(p.status);
                const badge = getPaymentBadge(p.status);
                const customerName =
                  p.user?.name?.trim() ||
                  p.request?.customerName?.trim() ||
                  p.user?.phone ||
                  p.request?.customerPhone ||
                  "-";
                const phone = p.user?.phone || p.request?.customerPhone || "";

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
                        {customerName}
                      </p>
                      {phone ? (
                        <p className="text-xs text-gray-500">{phone}</p>
                      ) : null}
                    </td>

                    <td className="px-4 py-3 text-xs">
                      <p className="font-mono text-gray-800">
                        {p.request?.reference || "-"}
                      </p>
                      <p className="text-gray-500">
                        {p.request?.service?.name ||
                          p.estimate?.estimateNumber ||
                          "-"}
                      </p>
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

                    <td className="px-4 py-3 text-xs">
                      <Link
                        href={`/payments/${p.id}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        View
                      </Link>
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