"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";
import { summarizePayments } from "@/lib/payment-summary";

type EstimatePaymentSummary = {
  id: string;
  amount: string | number;
  status?: string | null;
};

type EstimateRow = {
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
  validUntil?: string | null;
  createdAt: string;
  request?: {
    id?: string;
    reference?: string;
    customerName?: string;
    customerPhone?: string;
    service?: { name?: string | null } | null;
  } | null;
  _count?: {
    items?: number;
    payments?: number;
  };
  payments?: EstimatePaymentSummary[];
};

type RequestOption = {
  id: string;
  reference: string;
  customerName: string;
  customerPhone: string;
  service?: { name?: string | null } | null;
};

type DraftLineItem = {
  name: string;
  type: "SERVICE" | "MATERIAL" | "LABOR" | "ADJUSTMENT";
  quantity: string;
  unitPrice: string;
};

const ESTIMATE_STATUSES = [
  "ALL",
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

export default function AdminEstimatesPage() {
  const [estimates, setEstimates] = useState<EstimateRow[]>([]);
  const [requests, setRequests] = useState<RequestOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [taxRate, setTaxRate] = useState("0");
  const [customerNote, setCustomerNote] = useState("");
  const [items, setItems] = useState<DraftLineItem[]>([
    { name: "", type: "SERVICE", quantity: "1", unitPrice: "" },
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      if (search.trim()) {
        params.set("search", search.trim());
      }
      const query = params.toString() ? `?${params.toString()}` : "";

      const [estData, reqData] = await Promise.all([
        adminOpsRequest<EstimateRow[]>(`/api/v1/admin/estimates${query}`),
        adminOpsRequest<RequestOption[]>("/api/v1/admin/requests").catch(
          () => []
        ),
      ]);

      const estList = Array.isArray(estData) ? estData : [];
      const reqList = Array.isArray(reqData) ? reqData : [];
      setEstimates(estList);
      setRequests(reqList);
      if (reqList.length > 0 && !requestId) {
        setRequestId(reqList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load estimates"
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, requestId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const overview = useMemo(() => {
    let approvedValue = 0;
    let sentValue = 0;
    const seenPayments = new Set<string>();
    const allPayments: EstimatePaymentSummary[] = [];

    for (const est of estimates) {
      const st = (est.status ?? "").toUpperCase();
      const total = Number(est.totalAmount || 0);
      if (st === "APPROVED") approvedValue += total;
      if (st === "SENT") sentValue += total;

      for (const p of est.payments ?? []) {
        if (p.id && seenPayments.has(p.id)) continue;
        if (p.id) seenPayments.add(p.id);
        allPayments.push(p);
      }
    }

    const pay = summarizePayments(allPayments);
    return {
      totalCount: estimates.length,
      approvedValue,
      sentValue,
      paidAmount: pay.paidAmount,
    };
  }, [estimates]);

  const draftTotals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const q = Number(item.quantity || 0);
      const u = Number(item.unitPrice || 0);
      return sum + (Number.isFinite(q * u) ? q * u : 0);
    }, 0);
    const discount = Math.max(0, Number(discountAmount || 0) || 0);
    const tax = Math.max(0, Number(taxRate || 0) || 0);
    const taxable = Math.max(0, subtotal - discount);
    const taxAmt = (taxable * tax) / 100;
    const grandTotal = taxable + taxAmt;
    return { subtotal, discount, taxAmt, grandTotal };
  }, [items, discountAmount, taxRate]);

  function updateLineItem(
    index: number,
    field: keyof DraftLineItem,
    value: string
  ) {
    setItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  }

  function addLineItem() {
    setItems((prev) => [
      ...prev,
      { name: "", type: "SERVICE", quantity: "1", unitPrice: "" },
    ]);
  }

  function removeLineItem(index: number) {
    setItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)
    );
  }

  async function handleCreateEstimate(e: React.FormEvent) {
    e.preventDefault();
    if (!requestId) {
      setError("Please select a service request.");
      return;
    }
    const validItems = items.filter((item) => item.name.trim().length > 0);
    if (validItems.length === 0) {
      setError("Please enter at least one line item.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest("/api/v1/admin/estimates", {
        method: "POST",
        body: {
          requestId,
          discountAmount: Number(discountAmount || 0),
          taxRate: Number(taxRate || 0),
          customerNote: customerNote.trim() || undefined,
          items: validItems.map((item) => ({
            name: item.name.trim(),
            type: item.type,
            quantity: Number(item.quantity || 1),
            unitPrice: Number(item.unitPrice || 0),
          })),
        },
      });
      setItems([{ name: "", type: "SERVICE", quantity: "1", unitPrice: "" }]);
      setDiscountAmount("0");
      setTaxRate("0");
      setCustomerNote("");
      setShowCreate(false);
      setMessage("Estimate created.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create estimate"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEstimate(id: string) {
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/estimates/${id}`, {
        method: "DELETE",
      });
      setMessage("Estimate deleted.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete estimate"
      );
    }
  }

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Estimates</h1>
          <p className="mt-1 text-sm text-gray-600">
            Create itemized quotes, track customer approvals, and monitor payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            {ESTIMATE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === "ALL" ? "All Statuses" : st}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Search EST, REQ, customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />

          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            {showCreate ? "Close Form" : "+ New Estimate"}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Total Estimates</p>
          <p className="mt-1 text-xl font-semibold">{overview.totalCount}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs text-emerald-800">Approved Quote Value</p>
          <p className="mt-1 text-xl font-semibold text-emerald-900">
            ₹{overview.approvedValue.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <p className="text-xs text-amber-800">Sent / Pending Approval</p>
          <p className="mt-1 text-xl font-semibold text-amber-900">
            ₹{overview.sentValue.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <p className="text-xs text-indigo-800">Confirmed Collected</p>
          <p className="mt-1 text-xl font-semibold text-indigo-900">
            ₹{overview.paidAmount.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Create Estimate Builder */}
      {showCreate ? (
        <form
          onSubmit={handleCreateEstimate}
          className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-gray-900">
              Create New Estimate
            </h2>
            <p className="text-xs text-gray-500">
              Grand Total:{" "}
              <span className="font-semibold text-gray-900">
                ₹{draftTotals.grandTotal.toFixed(2)}
              </span>
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Service Request
              </label>
              <select
                value={requestId}
                onChange={(e) => setRequestId(e.target.value)}
                required
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
              >
                <option value="">Select Request</option>
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.reference} · {r.customerName} (
                    {r.service?.name ?? "Service"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Discount (₹)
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

          {/* Line Items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-gray-700">
                Line Items
              </label>
              <button
                type="button"
                onClick={addLineItem}
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                + Add Line Item
              </button>
            </div>

            {items.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3 md:grid-cols-12"
              >
                <input
                  type="text"
                  placeholder="Item name (e.g. AC Gas Refill)"
                  value={item.name}
                  onChange={(e) => updateLineItem(idx, "name", e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm md:col-span-5"
                />
                <select
                  value={item.type}
                  onChange={(e) => updateLineItem(idx, "type", e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm md:col-span-2"
                >
                  <option value="SERVICE">SERVICE</option>
                  <option value="MATERIAL">MATERIAL</option>
                  <option value="LABOR">LABOR</option>
                  <option value="ADJUSTMENT">ADJUSTMENT</option>
                </select>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) =>
                    updateLineItem(idx, "quantity", e.target.value)
                  }
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm md:col-span-2"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Unit Price"
                  value={item.unitPrice}
                  onChange={(e) =>
                    updateLineItem(idx, "unitPrice", e.target.value)
                  }
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm md:col-span-2"
                />
                <button
                  type="button"
                  onClick={() => removeLineItem(idx)}
                  className="text-xs font-medium text-red-600 hover:underline md:col-span-1"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Customer Note (optional)
            </label>
            <input
              type="text"
              placeholder="Visible to customer on estimate..."
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Estimate"}
            </button>
          </div>
        </form>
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
        <p className="text-sm text-gray-600">Loading estimates...</p>
      ) : estimates.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No estimates found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Estimate</th>
                <th className="px-4 py-3">Request & Service</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {estimates.map((est) => {
                const paySummary = summarizePayments(est.payments ?? []);
                return (
                  <tr key={est.id} className="border-t border-gray-200">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-gray-900">
                        {est.estimateNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {new Date(est.createdAt).toLocaleDateString()}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">
                        {est.request?.service?.name ?? "Service"}
                      </p>
                      <p className="font-mono text-xs text-gray-500">
                        {est.request?.reference ?? "-"}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">
                        {est.request?.customerName ?? "-"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {est.request?.customerPhone ?? "-"}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${getEstimateBadgeClass(
                          est.status
                        )}`}
                      >
                        {est.status}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs text-gray-600">
                      {est._count?.items ?? 0} item
                      {(est._count?.items ?? 0) === 1 ? "" : "s"}
                    </td>

                    <td className="px-4 py-3 font-semibold text-gray-900">
                      ₹{Number(est.totalAmount || 0).toFixed(2)}
                    </td>

                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      ₹{paySummary.paidAmount.toFixed(2)}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/estimates/${est.id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteEstimate(est.id)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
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