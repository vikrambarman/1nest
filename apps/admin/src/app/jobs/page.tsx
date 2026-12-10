"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";

type JobRow = {
  id: string;
  jobNumber: string;
  status: string;
  scheduledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  request?: {
    id?: string;
    reference?: string;
    status?: string;
    customerName?: string | null;
    customerPhone?: string | null;
    customerAddress?: string | null;
    service?: { name?: string | null; tier?: string | null } | null;
  } | null;
  worker?: {
    id?: string;
    name?: string | null;
    phone?: string | null;
  } | null;
};

type WorkerOption = {
  id: string;
  name: string | null;
  phone: string;
  status?: string;
};

type RequestOption = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerPhone: string;
  service?: { name?: string | null; tier?: string | null } | null;
};

const JOB_STATUSES = [
  "ALL",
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

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [requests, setRequests] = useState<RequestOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [workerFilter, setWorkerFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [assigningJobId, setAssigningJobId] = useState<string | null>(null);
  const [selectedWorkers, setSelectedWorkers] = useState<Record<string, string>>(
    {}
  );

  // Create Job state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRequestId, setNewRequestId] = useState("");
  const [newWorkerId, setNewWorkerId] = useState("");
  const [newScheduledAt, setNewScheduledAt] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [creatingJob, setCreatingJob] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadJobsAndWorkers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [jobsData, workersData, requestsData] = await Promise.all([
        adminOpsRequest<JobRow[]>("/api/v1/admin/jobs"),
        adminOpsRequest<WorkerOption[]>("/api/v1/admin/workers").catch(
          () => []
        ),
        adminOpsRequest<RequestOption[]>("/api/v1/admin/requests").catch(
          () => []
        ),
      ]);

      const jobList = Array.isArray(jobsData) ? jobsData : [];
      const workerList = Array.isArray(workersData) ? workersData : [];
      const reqList = Array.isArray(requestsData) ? requestsData : [];

      setJobs(jobList);
      setWorkers(workerList);
      setRequests(reqList);

      setSelectedWorkers((prev) => {
        const next = { ...prev };
        for (const j of jobList) {
          if (j.worker?.id && !next[j.id]) {
            next[j.id] = j.worker.id;
          }
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load jobs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobsAndWorkers();
  }, [loadJobsAndWorkers]);

  const availableRequestsForJob = useMemo(() => {
    const activeJobRequestIds = new Set(
      jobs
        .filter((j) => (j.status ?? "").toUpperCase() !== "CANCELLED")
        .map((j) => j.request?.id)
        .filter(Boolean)
    );

    return requests.filter((r) => {
      const st = (r.status ?? "").toUpperCase();
      if (st === "CANCELLED" || st === "CLOSED" || st === "COMPLETED") {
        return false;
      }
      return !activeJobRequestIds.has(r.id);
    });
  }, [jobs, requests]);

  const stats = useMemo(() => {
    let unassigned = 0;
    let active = 0;
    let completed = 0;

    for (const j of jobs) {
      const s = (j.status ?? "").toUpperCase();
      if (s === "UNASSIGNED") unassigned += 1;
      else if (s === "COMPLETED") completed += 1;
      else if (s !== "CANCELLED") active += 1;
    }

    return {
      total: jobs.length,
      unassigned,
      active,
      completed,
    };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (
        statusFilter !== "ALL" &&
        (j.status ?? "").toUpperCase() !== statusFilter
      ) {
        return false;
      }
      if (workerFilter !== "ALL") {
        if (workerFilter === "UNASSIGNED" && j.worker?.id) return false;
        if (workerFilter !== "UNASSIGNED" && j.worker?.id !== workerFilter) {
          return false;
        }
      }
      if (!q) return true;

      const jobCode = (j.jobNumber || j.id).toLowerCase();
      const reqRef = (j.request?.reference ?? "").toLowerCase();
      const serviceName = (j.request?.service?.name ?? "").toLowerCase();
      const custName = (j.request?.customerName ?? "").toLowerCase();
      const custPhone = (j.request?.customerPhone ?? "").toLowerCase();
      const workerName = (j.worker?.name ?? "").toLowerCase();
      const workerPhone = (j.worker?.phone ?? "").toLowerCase();

      return (
        jobCode.includes(q) ||
        reqRef.includes(q) ||
        serviceName.includes(q) ||
        custName.includes(q) ||
        custPhone.includes(q) ||
        workerName.includes(q) ||
        workerPhone.includes(q)
      );
    });
  }, [jobs, statusFilter, workerFilter, search]);

  async function handleAssignWorker(jobId: string) {
    const workerId = selectedWorkers[jobId];
    if (!workerId) {
      setError("Please select a worker first.");
      return;
    }

    setAssigningJobId(jobId);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/jobs/${jobId}/assign`, {
        method: "POST",
        body: { workerId },
      });
      setMessage("Worker assigned to job.");
      await loadJobsAndWorkers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to assign worker"
      );
    } finally {
      setAssigningJobId(null);
    }
  }

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    if (!newRequestId) {
      setError("Please select a service request to create a job.");
      return;
    }

    setCreatingJob(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest("/api/v1/admin/jobs", {
        method: "POST",
        body: {
          requestId: newRequestId,
          workerId: newWorkerId || undefined,
          scheduledAt: newScheduledAt
            ? new Date(newScheduledAt).toISOString()
            : undefined,
          notes: newNotes.trim() || undefined,
        },
      });
      setShowCreateModal(false);
      setNewRequestId("");
      setNewWorkerId("");
      setNewScheduledAt("");
      setNewNotes("");
      setMessage(
        newWorkerId
          ? "Job created and assigned to worker."
          : "Job created. Select a worker to assign."
      );
      await loadJobsAndWorkers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create job");
    } finally {
      setCreatingJob(false);
    }
  }

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Jobs</h1>
          <p className="mt-1 text-sm text-gray-600">
            Create service jobs, assign or reassign field workers, and track job progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            {JOB_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === "ALL" ? "All Statuses" : st}
              </option>
            ))}
          </select>

          <select
            value={workerFilter}
            onChange={(e) => setWorkerFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            <option value="ALL">All Workers</option>
            <option value="UNASSIGNED">Unassigned Only</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name ? `${w.name} (${w.phone})` : w.phone}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Search job, request, customer, worker..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />

          <button
            type="button"
            onClick={loadJobsAndWorkers}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setError("");
              setMessage("");
              setShowCreateModal((prev) => !prev);
            }}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {showCreateModal ? "Close Create Form" : "+ Create Job"}
          </button>
        </div>
      </div>

      {/* Create Job Panel */}
      {showCreateModal ? (
        <form
          onSubmit={handleCreateJob}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/30 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Create Job & Assign Worker
              </h2>
              <p className="text-xs text-gray-600">
                Select a paid or active request and optionally assign a worker right away.
              </p>
            </div>
            <Link
              href="/workers"
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Manage Workers →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Service Request *
              </label>
              <select
                value={newRequestId}
                onChange={(e) => setNewRequestId(e.target.value)}
                required
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Select request</option>
                {availableRequestsForJob.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.reference} · {r.service?.name ?? "Service"} ({r.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Worker (Optional)
              </label>
              <select
                value={newWorkerId}
                onChange={(e) => setNewWorkerId(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Assign later (Unassigned)</option>
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name ? `${w.name} (${w.phone})` : w.phone}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Scheduled Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={newScheduledAt}
                onChange={(e) => setNewScheduledAt(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Instructions for worker..."
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={creatingJob}
              className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {creatingJob ? "Creating..." : "Create Job"}
            </button>
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Total Jobs</p>
          <p className="mt-1 text-xl font-semibold">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <p className="text-xs text-amber-800">Unassigned</p>
          <p className="mt-1 text-xl font-semibold text-amber-900">
            {stats.unassigned}
          </p>
        </div>
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <p className="text-xs text-indigo-800">Active / In Progress</p>
          <p className="mt-1 text-xl font-semibold text-indigo-900">
            {stats.active}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs text-emerald-800">Completed</p>
          <p className="mt-1 text-xl font-semibold text-emerald-900">
            {stats.completed}
          </p>
        </div>
      </div>

      {workers.length === 0 && !loading ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-center justify-between gap-4">
          <span>No workers found. Create a worker first to assign jobs.</span>
          <Link
            href="/workers"
            className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800"
          >
            Go to Workers
          </Link>
        </div>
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
        <p className="text-sm text-gray-600">Loading jobs...</p>
      ) : filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No jobs match the current filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Job</th>
                <th className="px-4 py-3">Service & Request</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Assign Worker</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.map((j) => {
                const jobCode =
                  j.jobNumber || `JOB-${j.id.slice(-6).toUpperCase()}`;
                const custLabel =
                  j.request?.customerName?.trim() ||
                  j.request?.customerPhone ||
                  "-";
                const workerLabel = j.worker
                  ? j.worker.name?.trim() || j.worker.phone
                  : "Unassigned";
                const isFinalized =
                  (j.status ?? "").toUpperCase() === "COMPLETED" ||
                  (j.status ?? "").toUpperCase() === "CANCELLED";

                return (
                  <tr key={j.id} className="border-t border-gray-200">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-gray-900">
                        {jobCode}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {new Date(j.createdAt).toLocaleDateString()}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">
                        {j.request?.service?.name ?? "Service Job"}
                      </p>
                      <p className="font-mono text-xs text-gray-500">
                        {j.request?.reference ?? "-"}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{custLabel}</p>
                      {j.request?.customerPhone ? (
                        <p className="text-xs text-gray-500">
                          {j.request.customerPhone}
                        </p>
                      ) : null}
                    </td>

                    <td className="px-4 py-3">
                      <p
                        className={
                          j.worker
                            ? "font-medium text-gray-900"
                            : "text-xs italic text-gray-400"
                        }
                      >
                        {workerLabel}
                      </p>
                      {j.worker?.phone ? (
                        <p className="text-xs text-gray-500">
                          {j.worker.phone}
                        </p>
                      ) : null}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${getJobBadgeClass(
                          j.status
                        )}`}
                      >
                        {j.status}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedWorkers[j.id] ?? ""}
                          disabled={isFinalized || workers.length === 0}
                          onChange={(e) =>
                            setSelectedWorkers((prev) => ({
                              ...prev,
                              [j.id]: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs disabled:opacity-50"
                        >
                          <option value="">Select worker</option>
                          {workers.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name ? `${w.name} (${w.phone})` : w.phone}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={
                            assigningJobId === j.id ||
                            isFinalized ||
                            workers.length === 0
                          }
                          onClick={() => handleAssignWorker(j.id)}
                          className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                          {assigningJobId === j.id
                            ? "..."
                            : j.worker?.id
                            ? "Reassign"
                            : "Assign"}
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <Link
                        href={`/jobs/${j.id}`}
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