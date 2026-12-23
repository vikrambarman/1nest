"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { adminOpsRequest } from "@/lib/ops-api";
import { classifyPaymentStatus, summarizePayments } from "@/lib/payment-summary";

type EstimateLineItemRow = {
  id?: string;
  name: string;
  description?: string | null;
  type: "SERVICE" | "MATERIAL" | "LABOR" | "ADJUSTMENT";
  quantity: string | number;
  unitPrice: string | number;
  amount?: string | number;
};

type EstimatePaymentRow = {
  id: string;
  paymentNumber: string;
  purpose?: string | null;
  method?: string | null;
  status?: string | null;
  amount: string | number;
  paidAt?: string | null;
  createdAt: string;
};

type EstimateDetail = {
  id: string;
  estimateNumber: string;
  requestId: string;
  status: string;
  currency: string;
  subtotal: string | number;
  discountAmount: string | number;
  taxRate: string | number;
  taxAmount: string | number;
  totalAmount: string | number;
  customerNote?: string | null;
  adminNote?: string | null;
  rejectionReason?: string | null;
  validUntil?: string | null;
  sentAt?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  createdAt: string;
  request?: {
    id: string;
    reference: string;
    status: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string | null;
    customerAddress?: string | null;
    formData?: Record<string, unknown> | null;
    userId?: string | null;
    service?: { id: string; name: string; tier?: string } | null;
  } | null;
  items?: EstimateLineItemRow[];
  payments?: EstimatePaymentRow[];
};

const EDITABLE_ESTIMATE_STATUSES = [
  "DRAFT",
  "SENT",
  "APPROVED",
  "REJECTED",
  "EXPIRED",
  "CANCELLED",
] as const;

function getEstimateBadgeClass(status?: string) {
  const s = (status ?? "").toUpperCase();
  if (s === "APPROVED") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (s === "REJECTED" || s === "CANCELLED") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (s === "SENT") {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  if (s === "EXPIRED") {
    return "border-purple-200 bg-purple-50 text-purple-700";
  }
  return "border-gray-200 bg-gray-100 text-gray-700";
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

export default function AdminEstimateDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const [estimate, setEstimate] = useState<EstimateDetail | null>(null);
  const [status, setStatus] = useState("DRAFT");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [taxRate, setTaxRate] = useState("0");
  const [customerNote, setCustomerNote] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [items, setItems] = useState<
    Array<{
      name: string;
      description: string;
      type: "SERVICE" | "MATERIAL" | "LABOR" | "ADJUSTMENT";
      quantity: string;
      unitPrice: string;
    }>
  >([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const data = await adminOpsRequest<EstimateDetail>(
        `/api/v1/admin/estimates/${encodeURIComponent(id)}`
      );
      setEstimate(data);
      setStatus(data.status ?? "DRAFT");
      setDiscountAmount(String(Number(data.discountAmount || 0)));
      setTaxRate(String(Number(data.taxRate || 0)));
      setCustomerNote(data.customerNote ?? "");
      setAdminNote(data.adminNote ?? "");

      const mappedItems = (data.items ?? []).map((it) => ({
        name: it.name,
        description: it.description ?? "",
        type: (it.type ?? "SERVICE") as
          | "SERVICE"
          | "MATERIAL"
          | "LABOR"
          | "ADJUSTMENT",
        quantity: String(Number(it.quantity || 1)),
        unitPrice: String(Number(it.unitPrice || 0)),
      }));

      setItems(
        mappedItems.length > 0
          ? mappedItems
          : [
              {
                name: "",
                description: "",
                type: "SERVICE",
                quantity: "1",
                unitPrice: "0",
              },
            ]
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load estimate details"
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const liveSummary = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const q = Number(item.quantity || 0);
      const u = Number(item.unitPrice || 0);
      return sum + (Number.isFinite(q * u) ? q * u : 0);
    }, 0);
    const discount = Math.max(0, Number(discountAmount || 0) || 0);
    const tax = Math.max(0, Number(taxRate || 0) || 0);
    const taxableBase = Math.max(0, subtotal - discount);
    const taxAmount = (taxableBase * tax) / 100;
    const totalAmount = taxableBase + taxAmount;
    return { subtotal, discount, taxAmount, totalAmount };
  }, [items, discountAmount, taxRate]);

  function updateItem(
    index: number,
    field: "name" | "description" | "type" | "quantity" | "unitPrice",
    value: string
  ) {
    setItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  }

  function addItem() {
    setItems((prev) => [
      ...prev,
      {
        name: "",
        description: "",
        type: "SERVICE",
        quantity: "1",
        unitPrice: "0",
      },
    ]);
  }

  function removeItem(index: number) {
    setItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const validItems = items.filter((item) => item.name.trim().length > 0);
    if (validItems.length === 0) {
      setError("At least one line item is required.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/estimates/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: {
          status,
          discountAmount: Number(discountAmount || 0),
          taxRate: Number(taxRate || 0),
          customerNote: customerNote.trim() || null,
          adminNote: adminNote.trim() || null,
          items: validItems.map((item) => ({
            name: item.name.trim(),
            description: item.description.trim() || null,
            type: item.type,
            quantity: Number(item.quantity || 1),
            unitPrice: Number(item.unitPrice || 0),
          })),
        },
      });
      setMessage("Estimate updated.");
      await loadDetail();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update estimate"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSendToCustomer() {
    if (!estimate) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(
        `/api/v1/admin/estimates/${encodeURIComponent(estimate.id)}/send`,
        { method: "POST" }
      );
      setMessage("Estimate sent to customer (SENT).");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send estimate");
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelEstimate() {
    if (!estimate) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(
        `/api/v1/admin/estimates/${encodeURIComponent(estimate.id)}/cancel`,
        { method: "POST" }
      );
      setMessage("Estimate cancelled.");
      await loadDetail();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to cancel estimate"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    setError("");
    try {
      await adminOpsRequest(`/api/v1/admin/estimates/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      router.push("/estimates");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete estimate"
      );
      setSaving(false);
    }
  }

  const payments = Array.isArray(estimate?.payments) ? estimate.payments : [];
  const paymentSummary = useMemo(() => summarizePayments(payments), [payments]);
  const formEntries = useMemo(() => {
    const fd = estimate?.request?.formData;
    if (!fd || typeof fd !== "object") return [];
    return Object.entries(fd).filter(
      ([, v]) => v !== null && v !== undefined && String(v).trim().length > 0
    );
  }, [estimate?.request?.formData]);

  const title = estimate
    ? `${estimate.request?.service?.name || "Estimate"} · ${estimate.request?.customerName || estimate.estimateNumber}`
    : "Estimate Detail";

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
            {estimate ? (
              <>
                <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-0.5 font-mono text-xs text-gray-700">
                  {estimate.estimateNumber}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getEstimateBadgeClass(
                    estimate.status
                  )}`}
                >
                  {estimate.status}
                </span>
              </>
            ) : null}
          </div>
          {estimate?.request ? (
            <p className="mt-1 text-xs text-gray-500">
              Request: {estimate.request.reference} · Customer:{" "}
              {estimate.request.customerName} ({estimate.request.customerPhone})
            </p>
          ) : null}
          {formEntries.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {formEntries.map(([k, v]) => (
                <span
                  key={k}
                  className="rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] text-gray-700"
                >
                  <strong className="capitalize">
                    {k.replace(/[_-]+/g, " ")}:
                  </strong>{" "}
                  {String(v)}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {estimate?.status === "DRAFT" ? (
            <button
              type="button"
              disabled={saving}
              onClick={handleSendToCustomer}
              className="rounded-xl bg-amber-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              Send to Customer
            </button>
          ) : null}
          {estimate &&
          estimate.status !== "CANCELLED" &&
          estimate.status !== "APPROVED" ? (
            <button
              type="button"
              disabled={saving}
              onClick={handleCancelEstimate}
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              Cancel Estimate
            </button>
          ) : null}
          {estimate?.request?.id ? (
            <Link
              href={`/requests/${estimate.request.id}`}
              className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Open Request
            </Link>
          ) : null}
          <Link
            href="/estimates"
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            ← Back to Estimates
          </Link>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-600">Loading estimate details...</p>
      ) : error && !estimate ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : !estimate ? null : (
        <>
          {/* KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-medium text-gray-500">
                Estimate Total
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-gray-900">
                ₹{liveSummary.totalAmount.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Subtotal ₹{liveSummary.subtotal.toFixed(2)}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
              <p className="text-xs font-medium text-emerald-800">
                Confirmed Paid
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-emerald-900">
                ₹{paymentSummary.paidAmount.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                {paymentSummary.paidCount} paid payment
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

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
              <p className="text-xs font-medium text-indigo-800">
                Remaining Balance
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-indigo-900">
                ₹
                {Math.max(
                  0,
                  liveSummary.totalAmount - paymentSummary.paidAmount
                ).toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-indigo-700">
                Total minus confirmed paid
              </p>
            </div>
          </section>

          {/* Line Items & Estimate Editor */}
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-gray-200 bg-white p-5 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Itemized Breakdown & Status
                </h2>
                <p className="text-xs text-gray-500">
                  Edit line items, tax, discount, or transition estimate status.
                </p>
              </div>
              <button
                type="button"
                onClick={addItem}
                className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50"
              >
                + Add Line Item
              </button>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2.5">Item Name</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Qty</th>
                    <th className="px-3 py-2.5">Unit Price (₹)</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                    <th className="px-3 py-2.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => {
                    const lineTotal =
                      (Number(item.quantity || 0) || 0) *
                      (Number(item.unitPrice || 0) || 0);
                    return (
                      <tr key={idx} className="border-t border-gray-200">
                        <td className="px-3 py-2">
                          <input
                            value={item.name}
                            onChange={(e) =>
                              updateItem(idx, "name", e.target.value)
                            }
                            placeholder="Item name"
                            className="w-full rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={item.type}
                            onChange={(e) =>
                              updateItem(idx, "type", e.target.value)
                            }
                            className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-sm"
                          >
                            <option value="SERVICE">SERVICE</option>
                            <option value="MATERIAL">MATERIAL</option>
                            <option value="LABOR">LABOR</option>
                            <option value="ADJUSTMENT">ADJUSTMENT</option>
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={item.quantity}
                            onChange={(e) =>
                              updateItem(idx, "quantity", e.target.value)
                            }
                            className="w-24 rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitPrice}
                            onChange={(e) =>
                              updateItem(idx, "unitPrice", e.target.value)
                            }
                            className="w-28 rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-medium">
                          ₹{lineTotal.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="text-xs text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pricing & Status Fields */}
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Estimate Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
                >
                  {EDITABLE_ESTIMATE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Discount Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Tax Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Customer Note
                </label>
                <textarea
                  rows={2}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="Note visible to customer..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Admin Note
                </label>
                <textarea
                  rows={2}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Internal admin note..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            {/* Totals Summary Box */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-gray-50 p-4 text-sm">
              <div className="space-y-1 text-xs text-gray-600">
                <p>Subtotal: ₹{liveSummary.subtotal.toFixed(2)}</p>
                <p>Discount: -₹{liveSummary.discount.toFixed(2)}</p>
                <p>Tax: +₹{liveSummary.taxAmount.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Grand Total</p>
                <p className="text-xl font-semibold text-gray-900">
                  ₹{liveSummary.totalAmount.toFixed(2)}
                </p>
              </div>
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
                {saving ? "Saving..." : "Save Estimate"}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="rounded-xl border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Delete Estimate
              </button>
            </div>
          </form>

          {/* Linked Payments */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900">
              Estimate Payments ({payments.length})
            </h2>
            {payments.length === 0 ? (
              <p className="mt-3 text-sm text-gray-600">
                No payments recorded against this estimate yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5 text-sm">
                {payments.map((p) => {
                  const badge = getPaymentBadge(p.status);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-gray-100 p-3"
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold text-gray-900">
                          {p.paymentNumber}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {p.method ?? "-"} · {p.purpose ?? "ESTIMATE"} ·{" "}
                          {new Date(p.paidAt ?? p.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          ₹{Number(p.amount || 0).toFixed(2)}
                        </p>
                        <span
                          className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
