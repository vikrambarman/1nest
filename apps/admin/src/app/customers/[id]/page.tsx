"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { adminOpsRequest } from "@/lib/ops-api";

type CustomerRequestRow = {
  id: string;
  reference: string;
  status: string;
  customerAddress?: string | null;
  createdAt: string;
  service?: { name?: string | null } | null;
};

type CustomerPaymentRow = {
  id: string;
  paymentNumber: string;
  purpose?: string | null;
  amount: string | number;
  method?: string | null;
  status?: string | null;
  paidAt?: string | null;
  createdAt: string;
};

type CustomerDetail = {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
  role: string;
  status: string;
  createdAt: string;
  requests?: CustomerRequestRow[];
  payments?: CustomerPaymentRow[];
};

type PaymentBucket = "PAID" | "INITIATED" | "FAILED" | "REFUNDED";

function classifyPaymentStatus(rawStatus?: string | null): PaymentBucket {
  const s = (rawStatus ?? "").trim().toUpperCase();
  if (s === "PAID" || s === "SUCCESS" || s === "SUCCEEDED" || s === "COMPLETED" || s === "CAPTURED") {
    return "PAID";
  }
  if (s === "REFUNDED" || s === "PARTIALLY_REFUNDED") {
    return "REFUNDED";
  }
  if (s === "FAILED" || s === "CANCELLED" || s === "CANCELED" || s === "EXPIRED") {
    return "FAILED";
  }
  return "INITIATED";
}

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

function getRequestBadgeClass(status?: string) {
  const s = (status ?? "").toUpperCase();
  if (s === "COMPLETED" || s === "CLOSED") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (s === "CANCELLED" || s === "REJECTED") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (s === "IN_PROGRESS" || s === "ASSIGNED" || s === "CONFIRMED") {
    return "border-indigo-200 bg-indigo-50 text-indigo-700";
  }
  return "border-gray-200 bg-gray-100 text-gray-700";
}

export default function AdminCustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | PaymentBucket>("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const data = await adminOpsRequest<CustomerDetail>(
        `/api/v1/admin/customers/${encodeURIComponent(id)}`
      );
      setCustomer(data);
      setName(data.name ?? "");
      setPhone(data.phone ?? "");
      setEmail(data.email ?? "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load customer details"
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/customers/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: {
          name: name.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
        },
      });
      setMessage("Customer profile updated.");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update customer");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    setError("");
    try {
      await adminOpsRequest(`/api/v1/admin/customers/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      router.push("/customers");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete customer");
      setSaving(false);
    }
  }

  const requests = Array.isArray(customer?.requests) ? customer.requests : [];
  const payments = Array.isArray(customer?.payments) ? customer.payments : [];

  const paymentSummary = useMemo(() => {
    return payments.reduce(
      (acc, p) => {
        const amt = Number(p.amount || 0);
        const bucket = classifyPaymentStatus(p.status);
        if (bucket === "PAID") {
          acc.paidAmount += amt;
          acc.paidCount += 1;
        } else if (bucket === "INITIATED") {
          acc.initiatedAmount += amt;
          acc.initiatedCount += 1;
        } else if (bucket === "FAILED") {
          acc.failedAmount += amt;
          acc.failedCount += 1;
        } else if (bucket === "REFUNDED") {
          acc.refundedAmount += amt;
          acc.refundedCount += 1;
        }
        return acc;
      },
      {
        paidAmount: 0,
        paidCount: 0,
        initiatedAmount: 0,
        initiatedCount: 0,
        failedAmount: 0,
        failedCount: 0,
        refundedAmount: 0,
        refundedCount: 0,
      }
    );
  }, [payments]);

  const filteredPayments = useMemo(() => {
    if (paymentFilter === "ALL") return payments;
    return payments.filter(
      (p) => classifyPaymentStatus(p.status) === paymentFilter
    );
  }, [payments, paymentFilter]);

  const latestAddress =
    requests.find((r) => r.customerAddress)?.customerAddress ?? "-";

  const displayTitle = customer
    ? customer.name?.trim() || customer.phone || "Customer"
    : "Customer Detail";

  const shortRef = customer?.id
    ? `CUST-${customer.id.slice(-6).toUpperCase()}`
    : "";

  const initials = (customer?.name?.trim() || customer?.phone || "C")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-900 text-sm font-semibold text-white">
            {initials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold text-gray-900">
                {displayTitle}
              </h1>
              {shortRef ? (
                <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-0.5 font-mono text-xs text-gray-600">
                  {shortRef}
                </span>
              ) : null}
              {customer?.status ? (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  {customer.status}
                </span>
              ) : null}
            </div>
            {customer ? (
              <p className="mt-1 text-xs text-gray-500">
                {customer.phone}
                {customer.email ? ` · ${customer.email}` : ""} · Joined{" "}
                {new Date(customer.createdAt).toLocaleDateString()}
              </p>
            ) : null}
          </div>
        </div>

        <Link
          href="/customers"
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          ← Back to Customers
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-gray-600">Loading customer details...</p>
      ) : error && !customer ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : !customer ? null : (
        <>
          {/* Payment Breakdown Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
              <p className="text-xs font-medium text-emerald-800">
                Total Paid (Confirmed)
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-emerald-900">
                ₹{paymentSummary.paidAmount.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                {paymentSummary.paidCount} successful payment
                {paymentSummary.paidCount === 1 ? "" : "s"}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
              <p className="text-xs font-medium text-amber-800">
                Initiated / Unpaid
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-amber-900">
                ₹{paymentSummary.initiatedAmount.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-amber-700">
                {paymentSummary.initiatedCount} awaiting completion
              </p>
            </div>

            <div className="rounded-2xl border border-red-200 bg-red-50/40 p-4">
              <p className="text-xs font-medium text-red-800">
                Failed / Cancelled
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-red-900">
                ₹{paymentSummary.failedAmount.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-red-700">
                {paymentSummary.failedCount} unsuccessful attempt
                {paymentSummary.failedCount === 1 ? "" : "s"}
              </p>
            </div>

            <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4">
              <p className="text-xs font-medium text-purple-800">Refunded</p>
              <p className="mt-1.5 text-2xl font-semibold text-purple-900">
                ₹{paymentSummary.refundedAmount.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-purple-700">
                {paymentSummary.refundedCount} refund
                {paymentSummary.refundedCount === 1 ? "" : "s"} processed
              </p>
            </div>
          </section>

          {/* Profile Info & Edit Form */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Profile & Service Overview
              </h2>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Full Name</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {customer.name || "Not provided"}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Mobile Number</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {customer.phone || "-"}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Email Address</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {customer.email || "Not provided"}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Total Requests</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {requests.length}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                  <dt className="text-xs text-gray-500">
                    Latest Service Address
                  </dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {latestAddress}
                  </dd>
                </div>
              </dl>
            </section>

            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
            >
              <h2 className="text-base font-semibold text-gray-900">
                Update Customer Details
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Name
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter customer name"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Phone
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Email
                </label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                />
              </div>

              {message ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  {message}
                </div>
              ) : null}

              {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              ) : null}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDelete}
                  className="rounded-xl border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Delete Customer
                </button>
              </div>
            </form>
          </div>

          {/* Payment History with Status Filter Tabs */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Payment Ledger ({payments.length})
                </h2>
                <p className="text-xs text-gray-500">
                  Clear breakdown of paid, initiated, failed, and refunded
                  transactions.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: "ALL", label: `All (${payments.length})` },
                    { key: "PAID", label: `Paid (${paymentSummary.paidCount})` },
                    {
                      key: "INITIATED",
                      label: `Initiated (${paymentSummary.initiatedCount})`,
                    },
                    {
                      key: "FAILED",
                      label: `Failed (${paymentSummary.failedCount})`,
                    },
                    {
                      key: "REFUNDED",
                      label: `Refunded (${paymentSummary.refundedCount})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPaymentFilter(tab.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      paymentFilter === tab.key
                        ? "bg-gray-900 text-white"
                        : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredPayments.length === 0 ? (
              <p className="mt-4 text-sm text-gray-600">
                No payments in this category.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                    <tr>
                      <th className="px-4 py-3">Payment No</th>
                      <th className="px-4 py-3">Purpose</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((p) => {
                      const badge = getPaymentBadge(p.status);
                      const isPaid = classifyPaymentStatus(p.status) === "PAID";
                      return (
                        <tr key={p.id} className="border-t border-gray-200">
                          <td className="px-4 py-3 font-mono text-xs font-medium">
                            {p.paymentNumber}
                          </td>
                          <td className="px-4 py-3">{p.purpose ?? "-"}</td>
                          <td className="px-4 py-3">{p.method ?? "-"}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-600">
                            {new Date(
                              p.paidAt ?? p.createdAt
                            ).toLocaleString()}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-semibold ${
                              isPaid ? "text-emerald-700" : "text-gray-700"
                            }`}
                          >
                            ₹{Number(p.amount || 0).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Service Requests */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900">
              Service Requests ({requests.length})
            </h2>
            {requests.length === 0 ? (
              <p className="mt-3 text-sm text-gray-600">
                No service requests linked to this customer.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {requests.map((r) => (
                  <Link
                    key={r.id}
                    href={`/requests/${r.id}`}
                    className="rounded-xl border border-gray-200 p-3.5 transition hover:border-gray-300 hover:bg-gray-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-gray-900">
                        {r.reference}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${getRequestBadgeClass(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-gray-800">
                      {r.service?.name ?? "Service Request"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}