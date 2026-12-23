"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
    formData?: Record<string, unknown> | null;
    service?: { name?: string | null; tier?: string | null } | null;
  } | null;
  _count?: {
    items?: number;
    payments?: number;
  };
  payments?: EstimatePaymentSummary[];
};

type EligibleRequestRow = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string | null;
  preferredAt?: string | null;
  formData?: Record<string, unknown> | null;
  createdAt: string;
  service?: {
    id?: string;
    name?: string | null;
    tier?: string | null;
    visitFee?: string | number | null;
    basePrice?: string | number | null;
  } | null;
  estimates?: Array<{
    id: string;
    estimateNumber: string;
    status: string;
    totalAmount: string | number;
  }>;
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

const LINE_ITEM_PRESETS: Array<{ label: string; items: DraftLineItem[] }> = [
  {
    label: "Standard Inspection + Work",
    items: [
      { name: "Site Inspection / Diagnosis", type: "SERVICE", quantity: "1", unitPrice: "200" },
      { name: "Standard Labor Charge", type: "LABOR", quantity: "1", unitPrice: "500" },
    ],
  },
  {
    label: "Repair + Material Pack",
    items: [
      { name: "Repair Service Charge", type: "SERVICE", quantity: "1", unitPrice: "400" },
      { name: "Replacement Parts / Materials", type: "MATERIAL", quantity: "1", unitPrice: "800" },
      { name: "Technician Labor", type: "LABOR", quantity: "1", unitPrice: "350" },
    ],
  },
  {
    label: "Event / Occasion Setup",
    items: [
      { name: "Event Base Setup Package", type: "SERVICE", quantity: "1", unitPrice: "2500" },
      { name: "Decoration & Material Supply", type: "MATERIAL", quantity: "1", unitPrice: "1500" },
      { name: "Setup & Teardown Team", type: "LABOR", quantity: "1", unitPrice: "1000" },
    ],
  },
];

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

function getOccasionSnippet(formData?: Record<string, unknown> | null) {
  if (!formData || typeof formData !== "object") return "";
  const entries = Object.entries(formData).filter(
    ([, v]) => v !== null && v !== undefined && String(v).trim().length > 0
  );
  if (entries.length === 0) return "";
  const occasion = entries.find(([k]) => k.toLowerCase().includes("occasion"));
  if (occasion) return String(occasion[1]);
  return entries
    .slice(0, 2)
    .map(([k, v]) => `${k.replace(/[_-]+/g, " ")}: ${String(v)}`)
    .join(" · ");
}

function AdminEstimatesContent() {
  const searchParams = useSearchParams();
  const presetRequestId = searchParams.get("requestId") ?? "";
  const presetCreate = searchParams.get("create") === "1";

  const [estimates, setEstimates] = useState<EstimateRow[]>([]);
  const [eligibleRequests, setEligibleRequests] = useState<
    EligibleRequestRow[]
  >([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [requestSearch, setRequestSearch] = useState("");
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);

  const [showQueue, setShowQueue] = useState(true);
  const [showCreate, setShowCreate] = useState(presetCreate);
  const [requestId, setRequestId] = useState(presetRequestId);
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

  useEffect(() => {
    if (presetRequestId) setRequestId(presetRequestId);
    if (presetCreate) setShowCreate(true);
  }, [presetRequestId, presetCreate]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const estParams = new URLSearchParams();
      if (statusFilter && statusFilter !== "ALL") {
        estParams.set("status", statusFilter);
      }
      if (search.trim()) {
        estParams.set("search", search.trim());
      }
      const estQuery = estParams.toString() ? `?${estParams.toString()}` : "";

      const reqParams = new URLSearchParams();
      reqParams.set("needsEstimateOnly", "true");
      reqParams.set("limit", "100");
      if (requestSearch.trim()) {
        reqParams.set("search", requestSearch.trim());
      }

      const [estData, reqData] = await Promise.all([
        adminOpsRequest<EstimateRow[]>(`/api/v1/admin/estimates${estQuery}`),
        adminOpsRequest<EligibleRequestRow[]>(
          `/api/v1/admin/estimates/eligible-requests?${reqParams.toString()}`
        ).catch(() => []),
      ]);

      const estList = Array.isArray(estData) ? estData : [];
      const reqList = Array.isArray(reqData) ? reqData : [];
      setEstimates(estList);
      setEligibleRequests(reqList);

      // Clear selections that are no longer DRAFT
      const validDraftIds = new Set(
        estList.filter((e) => e.status === "DRAFT").map((e) => e.id)
      );
      setSelectedDraftIds((prev) => prev.filter((id) => validDraftIds.has(id)));

      if (!presetRequestId && !requestId && reqList.length > 0) {
        setRequestId(reqList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load estimates"
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, requestSearch, presetRequestId, requestId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadData]);

  const draftRows = useMemo(
    () => estimates.filter((e) => e.status === "DRAFT"),
    [estimates]
  );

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
      needsEstimateCount: eligibleRequests.length,
      approvedValue,
      sentValue,
      paidAmount: pay.paidAmount,
    };
  }, [estimates, eligibleRequests.length]);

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

  function applyPreset(presetItems: DraftLineItem[]) {
    setItems(presetItems.map((it) => ({ ...it })));
  }

  function openQuickQuote(req: EligibleRequestRow) {
    setRequestId(req.id);
    setShowCreate(true);
    setMessage("");
    setError("");
    const basePrice = Number(req.service?.basePrice || 0);
    if (basePrice > 0) {
      setItems([
        {
          name: `${req.service?.name ?? "Service"} Base Charge`,
          type: "SERVICE",
          quantity: "1",
          unitPrice: String(basePrice),
        },
      ]);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleDraftSelect(id: string) {
    setSelectedDraftIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleSelectAllDrafts() {
    if (selectedDraftIds.length === draftRows.length) {
      setSelectedDraftIds([]);
    } else {
      setSelectedDraftIds(draftRows.map((d) => d.id));
    }
  }

  async function submitEstimate(sendImmediately: boolean) {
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
          sendImmediately,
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
      setMessage(
        sendImmediately
          ? "Estimate created and sent to customer (SENT)."
          : "Estimate saved as DRAFT."
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create estimate"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSendEstimate(id: string) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/estimates/${id}/send`, {
        method: "POST",
      });
      setMessage("Estimate sent to customer (SENT).");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send estimate");
    } finally {
      setSaving(false);
    }
  }

  async function handleBulkSend() {
    if (selectedDraftIds.length === 0) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await adminOpsRequest<{
        sentCount: number;
        failedCount: number;
        total: number;
      }>("/api/v1/admin/estimates/bulk-send", {
        method: "POST",
        body: { estimateIds: selectedDraftIds },
      });
      setSelectedDraftIds([]);
      setMessage(
        `Bulk send complete: ${res.sentCount} sent, ${res.failedCount} failed (of ${res.total}).`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk send failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEstimate(id: string) {
    setSaving(true);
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
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Estimates</h1>
          <p className="mt-1 text-sm text-gray-600">
            Triage pending TIER2/TIER3 requests, apply presets, create drafts,
            and bulk-send quotes.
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
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <p className="text-xs text-indigo-800">Needs Estimate (Queue)</p>
          <p className="mt-1 text-xl font-semibold text-indigo-900">
            {overview.needsEstimateCount}
          </p>
        </div>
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
      </div>

      {/* Create Estimate Builder */}
      {showCreate ? (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Create Estimate
              </h2>
              <p className="text-xs text-gray-500">
                Only active TIER2/TIER3 requests without an active draft/sent
                estimate are listed.
              </p>
            </div>
            <p className="text-sm text-gray-600">
              Grand Total:{" "}
              <span className="font-semibold text-gray-900">
                ₹{draftTotals.grandTotal.toFixed(2)}
              </span>
            </p>
          </div>

          {/* Searchable Request Selection + Discount/Tax */}
          <div className="grid gap-3 md:grid-cols-4">
            <div className="md:col-span-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700">
                  Service Request
                </label>
                <input
                  type="text"
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  placeholder="Filter requests..."
                  className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs"
                />
              </div>
              <select
                value={requestId}
                onChange={(e) => setRequestId(e.target.value)}
                required
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
              >
                <option value="">Select eligible request...</option>
                {eligibleRequests.map((r) => {
                  const occ = getOccasionSnippet(r.formData);
                  return (
                    <option key={r.id} value={r.id}>
                      {r.reference} · {r.customerName} (
                      {r.service?.name ?? "Service"} [{r.service?.tier ?? "-"}])
                      {occ ? ` — ${occ}` : ""}
                    </option>
                  );
                })}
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

          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500">Presets:</span>
            {LINE_ITEM_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.items)}
                className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
              >
                + {preset.label}
              </button>
            ))}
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

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => submitEstimate(false)}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save as Draft"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => submitEstimate(true)}
              className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {saving ? "Sending..." : "Save & Send"}
            </button>
          </div>
        </section>
      ) : null}

      {/* Needs Estimate Queue */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              Needs Estimate Queue ({eligibleRequests.length})
            </h2>
            <p className="text-xs text-gray-500">
              Pending TIER2/TIER3 requests without an active draft or sent
              quote.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowQueue((p) => !p)}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            {showQueue ? "Hide Queue" : "Show Queue"}
          </button>
        </div>

        {showQueue ? (
          eligibleRequests.length === 0 ? (
            <p className="text-sm text-gray-500">
              All eligible TIER2/TIER3 requests currently have estimates.
            </p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {eligibleRequests.slice(0, 9).map((req) => {
                const occ = getOccasionSnippet(req.formData);
                return (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-gray-900">
                          {req.reference}
                        </span>
                        <span className="rounded-full border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-medium text-indigo-700">
                          {req.service?.tier ?? "TIER2"}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-gray-900">
                        {req.service?.name ?? "Service"}
                      </p>
                      <p className="text-xs text-gray-600">
                        {req.customerName} · {req.customerPhone}
                      </p>
                      {occ ? (
                        <p className="mt-1 text-[11px] text-gray-500">{occ}</p>
                      ) : null}
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <Link
                        href={`/requests/${req.id}`}
                        className="text-xs text-gray-600 hover:underline"
                      >
                        Request
                      </Link>
                      <button
                        type="button"
                        onClick={() => openQuickQuote(req)}
                        className="rounded-lg bg-gray-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-gray-800"
                      >
                        Quick Quote
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : null}
      </section>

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

      {/* Bulk Action Bar */}
      {selectedDraftIds.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <p className="font-medium text-amber-900">
            {selectedDraftIds.length} draft estimate
            {selectedDraftIds.length === 1 ? "" : "s"} selected
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDraftIds([])}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleBulkSend}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              Send Selected ({selectedDraftIds.length})
            </button>
          </div>
        </div>
      ) : null}

      {/* Estimates Table */}
      {loading ? (
        <p className="text-sm text-gray-600">Loading estimates...</p>
      ) : estimates.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No estimates found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all drafts"
                    checked={
                      draftRows.length > 0 &&
                      selectedDraftIds.length === draftRows.length
                    }
                    onChange={toggleSelectAllDrafts}
                    disabled={draftRows.length === 0}
                  />
                </th>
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
                const isDraft = est.status === "DRAFT";
                return (
                  <tr key={est.id} className="border-t border-gray-200">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        disabled={!isDraft}
                        checked={selectedDraftIds.includes(est.id)}
                        onChange={() => toggleDraftSelect(est.id)}
                      />
                    </td>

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
                        {est.request?.service?.tier
                          ? ` · ${est.request.service.tier}`
                          : ""}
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
                      <div className="flex items-center gap-2.5">
                        {isDraft ? (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleSendEstimate(est.id)}
                            className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                          >
                            Send
                          </button>
                        ) : null}
                        <Link
                          href={`/estimates/${est.id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          disabled={saving}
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

export default function AdminEstimatesPage() {
  return (
    <Suspense
      fallback={<main className="p-6 text-sm text-gray-600">Loading...</main>}
    >
      <AdminEstimatesContent />
    </Suspense>
  );
}
