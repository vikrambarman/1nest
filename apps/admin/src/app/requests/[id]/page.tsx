"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { adminOpsRequest } from "@/lib/ops-api";
import { classifyPaymentStatus, summarizePayments } from "@/lib/payment-summary";

type RequestEstimateRow = {
  id: string;
  estimateNumber: string;
  status: string;
  totalAmount: string | number;
  createdAt: string;
};

type RequestPaymentRow = {
  id: string;
  paymentNumber: string;
  purpose?: string | null;
  method?: string | null;
  status?: string | null;
  amount: string | number;
  paidAt?: string | null;
  createdAt: string;
};

type RequestJobRow = {
  id: string;
  jobNumber: string;
  status: string;
  scheduledAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  worker?: {
    id: string;
    name: string | null;
    phone: string;
  } | null;
};

type RequestHistoryRow = {
  id: string;
  fromStatus?: string | null;
  toStatus: string;
  note?: string | null;
  createdAt: string;
};

type RequestDetail = {
  id: string;
  reference: string;
  serviceId: string;
  userId?: string | null;
  status: string;
  source: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerAddress?: string | null;
  preferredAt?: string | null;
  notes?: string | null;
  adminNotes?: string | null;
  formData?: Record<string, unknown> | null;
  createdAt: string;
  service?: {
    id: string;
    name: string;
    tier?: string;
    executionType?: string;
    collectionType?: string;
  } | null;
  user?: {
    id: string;
    name: string | null;
    phone: string;
  } | null;
  estimates?: RequestEstimateRow[];
  payments?: RequestPaymentRow[];
  jobs?: RequestJobRow[];
  history?: RequestHistoryRow[];
};

const EDITABLE_STATUSES = [
  "NEW",
  "CONTACTED",
  "VISIT_SCHEDULED",
  "VISIT_COMPLETED",
  "ESTIMATE_SENT",
  "ESTIMATE_APPROVED",
  "ESTIMATE_REJECTED",
  "WORK_IN_PROGRESS",
  "COMPLETED",
  "PAYMENT_PENDING",
  "CLOSED",
  "CANCELLED",
] as const;

function getRequestBadgeClass(status?: string) {
  const s = (status ?? "").toUpperCase();
  if (s === "COMPLETED" || s === "CLOSED") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (s === "CANCELLED" || s === "ESTIMATE_REJECTED") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (s === "PAYMENT_PENDING" || s === "ESTIMATE_SENT") {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  if (
    s === "WORK_IN_PROGRESS" ||
    s === "ESTIMATE_APPROVED" ||
    s === "VISIT_SCHEDULED" ||
    s === "VISIT_COMPLETED" ||
    s === "CONTACTED"
  ) {
    return "border-indigo-200 bg-indigo-50 text-indigo-700";
  }
  return "border-sky-200 bg-sky-50 text-sky-700";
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

function formatFormEntries(formData?: Record<string, unknown> | null) {
  if (!formData || typeof formData !== "object") return [];
  return Object.entries(formData).filter(([, val]) => {
    if (val === null || val === undefined) return false;
    return String(val).trim().length > 0;
  });
}

export default function AdminRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const [reqDetail, setReqDetail] = useState<RequestDetail | null>(null);
  const [status, setStatus] = useState("NEW");
  const [customerAddress, setCustomerAddress] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [historyNote, setHistoryNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const data = await adminOpsRequest<RequestDetail>(
        `/api/v1/admin/requests/${encodeURIComponent(id)}`
      );
      setReqDetail(data);
      setStatus(data.status ?? "NEW");
      setCustomerAddress(data.customerAddress ?? "");
      setAdminNotes(data.adminNotes ?? "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load request details"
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
      await adminOpsRequest(`/api/v1/admin/requests/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: {
          status,
          customerAddress: customerAddress.trim() || null,
          adminNotes: adminNotes.trim() || null,
          historyNote: historyNote.trim() || undefined,
        },
      });
      setHistoryNote("");
      setMessage("Request updated.");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update request");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStartWork() {
    if (!id) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/requests/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: {
          status: "WORK_IN_PROGRESS",
          historyNote:
            "Fixed-price TIER1 request moved to WORK_IN_PROGRESS for worker assignment",
        },
      });
      setStatus("WORK_IN_PROGRESS");
      setMessage("Request moved to WORK_IN_PROGRESS. Ready to assign worker.");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendEstimate(estimateId: string) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(
        `/api/v1/admin/estimates/${encodeURIComponent(estimateId)}/send`,
        { method: "POST" }
      );
      setMessage(
        "Estimate sent to customer. Request status synced to ESTIMATE_SENT."
      );
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send estimate");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    setError("");
    try {
      await adminOpsRequest(`/api/v1/admin/requests/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      router.push("/requests");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete request");
      setSaving(false);
    }
  }

  const estimates = Array.isArray(reqDetail?.estimates)
    ? reqDetail.estimates
    : [];
  const payments = Array.isArray(reqDetail?.payments) ? reqDetail.payments : [];
  const jobs = Array.isArray(reqDetail?.jobs) ? reqDetail.jobs : [];
  const history = Array.isArray(reqDetail?.history) ? reqDetail.history : [];
  const formEntries = useMemo(
    () => formatFormEntries(reqDetail?.formData),
    [reqDetail?.formData]
  );

  const isTier1 = reqDetail?.service?.tier === "TIER1";
  const paymentSummary = useMemo(() => summarizePayments(payments), [payments]);
  const isBookingPaid = paymentSummary.paidAmount > 0;

  const latestEstimateTotal = useMemo(() => {
    if (estimates.length === 0) return 0;
    return Number(estimates[0].totalAmount || 0);
  }, [estimates]);

  const title = reqDetail
    ? `${reqDetail.service?.name || "Service Request"} · ${reqDetail.customerName}`
    : "Request Detail";

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
            {reqDetail ? (
              <>
                <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-0.5 font-mono text-xs text-gray-700">
                  {reqDetail.reference}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getRequestBadgeClass(
                    reqDetail.status
                  )}`}
                >
                  {reqDetail.status}
                </span>
                {reqDetail.service?.tier ? (
                  <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    {reqDetail.service.tier}
                  </span>
                ) : null}
              </>
            ) : null}
          </div>
          {reqDetail ? (
            <p className="mt-1 text-xs text-gray-500">
              {reqDetail.customerPhone}
              {reqDetail.customerEmail ? ` · ${reqDetail.customerEmail}` : ""} ·
              Source: {reqDetail.source} · Created{" "}
              {new Date(reqDetail.createdAt).toLocaleString()}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          {reqDetail?.userId ? (
            <Link
              href={`/customers/${reqDetail.userId}`}
              className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Customer Profile
            </Link>
          ) : null}
          <Link
            href="/requests"
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            ← Back to Requests
          </Link>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-600">Loading request details...</p>
      ) : error && !reqDetail ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : !reqDetail ? null : (
        <>
          {/* KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

            <div className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-medium text-gray-500">
                {isTier1 ? "Pricing Mode" : "Latest Estimate"}
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-gray-900">
                {isTier1 ? "Fixed (TIER1)" : `₹${latestEstimateTotal.toFixed(2)}`}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {isTier1
                  ? "No estimate required"
                  : `${estimates.length} estimate${estimates.length === 1 ? "" : "s"}`}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-medium text-gray-500">Linked Jobs</p>
              <p className="mt-1.5 text-2xl font-semibold text-gray-900">
                {jobs.length}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Field execution records
              </p>
            </div>
          </section>

          {/* Info & Workflow Update Form */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Request & Customer Info
              </h2>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Service</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {reqDetail.service?.name ?? "-"}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Customer</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {reqDetail.customerName} ({reqDetail.customerPhone})
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                  <dt className="text-xs text-gray-500">Service Address</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {reqDetail.customerAddress || "Not provided"}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                  <dt className="text-xs text-gray-500">Customer Notes</dt>
                  <dd className="mt-0.5 font-medium text-gray-900">
                    {reqDetail.notes || "-"}
                  </dd>
                </div>
                {formEntries.length > 0 ? (
                  <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                    <dt className="text-xs text-gray-500">
                      Occasion & Submitted Details
                    </dt>
                    <dd className="mt-1.5 flex flex-wrap gap-2">
                      {formEntries.map(([key, val]) => (
                        <span
                          key={key}
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-800"
                        >
                          <strong className="font-semibold capitalize">
                            {key.replace(/[_-]+/g, " ")}:
                          </strong>{" "}
                          {String(val)}
                        </span>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
            >
              <h2 className="text-base font-semibold text-gray-900">
                Update Status & Notes
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Workflow Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
                  >
                    {EDITABLE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Service Address
                  </label>
                  <input
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Service address"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Admin Notes
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Internal notes..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Timeline Log Note (optional)
                </label>
                <input
                  value={historyNote}
                  onChange={(e) => setHistoryNote(e.target.value)}
                  placeholder="Reason or note for status log..."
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
                  Delete Request
                </button>
              </div>
            </form>
          </div>

          {/* Linked Jobs & Payments */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900">
                Linked Jobs ({jobs.length})
              </h2>
              {jobs.length === 0 ? (
                <p className="mt-3 text-sm text-gray-600">
                  No jobs created for this request yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5 text-sm">
                  {jobs.map((j) => (
                    <Link
                      key={j.id}
                      href={`/jobs/${j.id}`}
                      className="block rounded-xl border border-gray-100 p-3 hover:bg-gray-50"
                    >
                      <div className="flex items-center justify-between font-medium">
                        <span className="font-mono text-xs">{j.jobNumber}</span>
                        <span className="text-xs text-gray-700">
                          {j.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        Worker:{" "}
                        {j.worker?.name || j.worker?.phone || "Unassigned"}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900">
                Payments ({payments.length})
              </h2>
              {payments.length === 0 ? (
                <p className="mt-3 text-sm text-gray-600">
                  No payments recorded for this request.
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
                            {p.method ?? "-"} · {p.purpose ?? "Service"}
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
          </div>

          {/* Tier-Aware Workflow Block + Status History */}
          <div className="grid gap-6 lg:grid-cols-2">
            {isTier1 ? (
              <section className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
                <h2 className="text-base font-semibold text-gray-900">
                  TIER1 Fixed-Price Workflow (No Estimate Needed)
                </h2>
                <p className="mt-2 text-sm text-gray-700">
                  Estimates are skipped for TIER1 fixed-price services. Once
                  payment is confirmed, move the request to{" "}
                  <span className="font-mono text-xs font-semibold">
                    WORK_IN_PROGRESS
                  </span>{" "}
                  and assign a worker directly.
                </p>

                {!isBookingPaid ? (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    Awaiting confirmed booking payment before starting work or
                    assigning a worker.
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-3">
                  {isBookingPaid &&
                  reqDetail.status !== "WORK_IN_PROGRESS" &&
                  reqDetail.status !== "COMPLETED" &&
                  reqDetail.status !== "CLOSED" &&
                  reqDetail.status !== "CANCELLED" ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleQuickStartWork}
                      className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                    >
                      {saving ? "Updating..." : "Move to WORK_IN_PROGRESS"}
                    </button>
                  ) : null}

                  {isBookingPaid ? (
                    <Link
                      href="/jobs"
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      Assign Worker in Jobs →
                    </Link>
                  ) : (
                    <span className="cursor-not-allowed rounded-xl bg-gray-200 px-4 py-2 text-sm font-medium text-gray-500">
                      Assign Worker (Locked until paid)
                    </span>
                  )}
                </div>
              </section>
            ) : (
              <section className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base font-semibold text-gray-900">
                    Estimates ({estimates.length})
                  </h2>
                  <Link
                    href={`/estimates?requestId=${encodeURIComponent(
                      reqDetail.id
                    )}&create=1`}
                    className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    + Create Estimate
                  </Link>
                </div>

                {estimates.length === 0 ? (
                  <p className="mt-3 text-sm text-gray-600">
                    No estimates created yet. Create a quote to send to the
                    customer.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5 text-sm">
                    {estimates.map((est) => (
                      <div
                        key={est.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3"
                      >
                        <div>
                          <p className="font-mono text-xs font-semibold text-gray-900">
                            {est.estimateNumber}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {new Date(est.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-semibold text-gray-900">
                              ₹{Number(est.totalAmount || 0).toFixed(2)}
                            </p>
                            <span className="mt-0.5 inline-flex rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                              {est.status}
                            </span>
                          </div>
                          {est.status === "DRAFT" ? (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleSendEstimate(est.id)}
                              className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                            >
                              Send
                            </button>
                          ) : null}
                          <Link
                            href={`/estimates/${est.id}`}
                            className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            <section className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900">
                Status History ({history.length})
              </h2>
              {history.length === 0 ? (
                <p className="mt-3 text-sm text-gray-600">
                  No history entries recorded.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5 text-sm">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-xl border border-gray-100 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-gray-900">
                          {h.fromStatus ? `${h.fromStatus} → ` : ""}
                          {h.toStatus}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(h.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {h.note ? (
                        <p className="mt-1 text-xs text-gray-600">{h.note}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}