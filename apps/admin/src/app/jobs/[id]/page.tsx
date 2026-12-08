"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { adminOpsRequest } from "@/lib/ops-api";
import { classifyPaymentStatus, summarizePayments } from "@/lib/payment-summary";

type JobPhotoItem = {
  id: string;
  type: string;
  url: string;
  caption?: string | null;
  createdAt: string;
};

type JobPaymentItem = {
  id: string;
  paymentNumber: string;
  purpose?: string | null;
  amount: string | number;
  method?: string | null;
  status?: string | null;
  paidAt?: string | null;
  createdAt: string;
};

type JobHistoryItem = {
  id: string;
  fromStatus?: string | null;
  toStatus: string;
  note?: string | null;
  createdAt: string;
};

type JobDetail = {
  id: string;
  jobNumber: string;
  status: string;
  scheduledAt?: string | null;
  startedAt?: string | null;
  arrivedAt?: string | null;
  completedAt?: string | null;
  cancellationReason?: string | null;
  notes?: string | null;
  createdAt: string;
  request?: {
    id: string;
    reference: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string | null;
    customerAddress?: string | null;
    service?: { name?: string | null } | null;
  } | null;
  worker?: {
    id: string;
    name: string | null;
    phone: string;
    email?: string | null;
  } | null;
  photos?: JobPhotoItem[];
  payments?: JobPaymentItem[];
  history?: JobHistoryItem[];
};

type WorkerOption = {
  id: string;
  name: string | null;
  phone: string;
};

const EDITABLE_JOB_STATUSES = [
  "UNASSIGNED",
  "ASSIGNED",
  "ON_THE_WAY",
  "ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;

function getJobBadgeClass(status?: string) {
  const s = (status ?? "").toUpperCase();
  if (s === "COMPLETED") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (s === "CANCELLED") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (s === "IN_PROGRESS" || s === "ON_THE_WAY" || s === "ARRIVED") {
    return "border-indigo-200 bg-indigo-50 text-indigo-700";
  }
  if (s === "ASSIGNED") {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }
  return "border-amber-200 bg-amber-50 text-amber-800";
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

export default function AdminJobDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const [job, setJob] = useState<JobDetail | null>(null);
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [selectedWorkerId, setSelectedWorkerId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("UNASSIGNED");
  const [notes, setNotes] = useState("");
  const [photoFilter, setPhotoFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadJobDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const [jobData, workersData] = await Promise.all([
        adminOpsRequest<JobDetail>(`/api/v1/admin/jobs/${encodeURIComponent(id)}`),
        adminOpsRequest<WorkerOption[]>("/api/v1/admin/workers").catch(
          () => []
        ),
      ]);

      setJob(jobData);
      setWorkers(Array.isArray(workersData) ? workersData : []);
      setSelectedWorkerId(jobData.worker?.id ?? "");
      setSelectedStatus(jobData.status ?? "UNASSIGNED");
      setNotes(jobData.notes ?? "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load job details"
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadJobDetail();
  }, [loadJobDetail]);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedWorkerId) {
      setError("Select a worker to assign.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(
        `/api/v1/admin/jobs/${encodeURIComponent(id)}/assign`,
        {
          method: "POST",
          body: { workerId: selectedWorkerId },
        }
      );
      setMessage("Worker assigned.");
      await loadJobDetail();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to assign worker"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateJob(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/jobs/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: {
          status: selectedStatus,
          notes: notes.trim() || null,
        },
      });
      setMessage("Job status & notes updated.");
      await loadJobDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update job");
    } finally {
      setSaving(false);
    }
  }

  const photos = Array.isArray(job?.photos) ? job.photos : [];
  const payments = Array.isArray(job?.payments) ? job.payments : [];
  const history = Array.isArray(job?.history) ? job.history : [];

  const paymentSummary = useMemo(() => summarizePayments(payments), [payments]);

  const filteredPhotos = useMemo(() => {
    if (photoFilter === "ALL") return photos;
    return photos.filter(
      (ph) => (ph.type ?? "").toUpperCase() === photoFilter
    );
  }, [photos, photoFilter]);

  const jobCode = job
    ? job.jobNumber || `JOB-${job.id.slice(-6).toUpperCase()}`
    : "Job Detail";

  const jobTitle = job?.request?.service?.name?.trim() || jobCode;

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold text-gray-900">{jobTitle}</h1>
            {job ? (
              <>
                <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-0.5 font-mono text-xs text-gray-700">
                  {jobCode}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getJobBadgeClass(
                    job.status
                  )}`}
                >
                  {job.status}
                </span>
              </>
            ) : null}
          </div>
          {job?.request ? (
            <p className="mt-1 text-xs text-gray-500">
              Request: {job.request.reference} · Customer:{" "}
              {job.request.customerName} ({job.request.customerPhone})
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          {job?.request?.id ? (
            <Link
              href={`/requests/${job.request.id}`}
              className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Open Request
            </Link>
          ) : null}
          <Link
            href="/jobs"
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            ← Back to Jobs
          </Link>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-600">Loading job details...</p>
      ) : error && !job ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : !job ? null : (
        <>
          {/* Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-medium text-gray-500">Assigned Worker</p>
              <p className="mt-1.5 text-lg font-semibold text-gray-900">
                {job.worker?.name || job.worker?.phone || "Unassigned"}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {job.worker?.phone ?? "Awaiting assignment"}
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
                {paymentSummary.initiatedCount} pending completion
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-medium text-gray-500">Job Photos</p>
              <p className="mt-1.5 text-2xl font-semibold text-gray-900">
                {photos.length}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Before, during, after & proof
              </p>
            </div>
          </section>

          {/* Assignment & Status Controls */}
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleAssign}
              className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
            >
              <h2 className="text-base font-semibold text-gray-900">
                Worker Assignment
              </h2>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Assign Field Worker
                </label>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
                >
                  <option value="">Select a worker</option>
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name ? `${w.name} (${w.phone})` : w.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-gray-50 p-3 text-xs text-gray-600 space-y-1">
                <p>
                  <span className="font-medium text-gray-800">Address:</span>{" "}
                  {job.request?.customerAddress || "-"}
                </p>
                <p>
                  <span className="font-medium text-gray-800">Scheduled:</span>{" "}
                  {job.scheduledAt
                    ? new Date(job.scheduledAt).toLocaleString()
                    : "-"}
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Assign Worker"}
              </button>
            </form>

            <form
              onSubmit={handleUpdateJob}
              className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
            >
              <h2 className="text-base font-semibold text-gray-900">
                Job Status & Notes
              </h2>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Status
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
                >
                  {EDITABLE_JOB_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Internal / Ops Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add job notes..."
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

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Job Update"}
              </button>
            </form>
          </div>

          {/* Photo Gallery */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-gray-900">
                Job Photos ({photos.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {["ALL", "BEFORE", "DURING", "AFTER", "PROOF"].map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setPhotoFilter(tp)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      photoFilter === tp
                        ? "bg-gray-900 text-white"
                        : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {tp}
                  </button>
                ))}
              </div>
            </div>

            {filteredPhotos.length === 0 ? (
              <p className="mt-4 text-sm text-gray-600">
                No photos uploaded for this filter.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {filteredPhotos.map((ph) => (
                  <div
                    key={ph.id}
                    className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
                  >
                    <a
                      href={ph.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block aspect-video w-full overflow-hidden bg-gray-100"
                    >
                      <img
                        src={ph.url}
                        alt={ph.caption || ph.type}
                        className="h-full w-full object-cover"
                      />
                    </a>
                    <div className="p-3 text-xs">
                      <span className="rounded-md border border-gray-200 bg-white px-2 py-0.5 font-medium text-gray-800">
                        {ph.type}
                      </span>
                      {ph.caption ? (
                        <p className="mt-1.5 text-gray-700">{ph.caption}</p>
                      ) : null}
                      <p className="mt-1 text-[11px] text-gray-500">
                        {new Date(ph.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Linked Payments & Status History */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900">
                Job Payments ({payments.length})
              </h2>
              {payments.length === 0 ? (
                <p className="mt-3 text-sm text-gray-600">
                  No payments recorded for this job.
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

            <section className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900">
                Status History ({history.length})
              </h2>
              {history.length === 0 ? (
                <p className="mt-3 text-sm text-gray-600">
                  No status transitions logged yet.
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