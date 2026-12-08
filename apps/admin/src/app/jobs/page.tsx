"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";

type WorkerOption = {
  id: string;
  name: string | null;
  phone: string;
};

type JobRow = {
  id: string;
  jobNumber: string;
  status: string;
  createdAt?: string;
  request: {
    id: string;
    reference: string;
    customerName: string;
    service?: { name: string } | null;
  };
  worker: {
    id: string;
    name: string | null;
    phone: string;
  } | null;
};

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [requestId, setRequestId] = useState("");
  const [selectedWorkerId, setSelectedWorkerId] = useState("");
  const [notes, setNotes] = useState("");
  const [assignMap, setAssignMap] = useState<Record<string, string>>({});
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [jobList, workerList] = await Promise.all([
        adminOpsRequest<JobRow[]>("/api/v1/admin/jobs"),
        adminOpsRequest<WorkerOption[]>("/api/v1/admin/workers"),
      ]);
      setJobs(Array.isArray(jobList) ? jobList : []);
      setWorkers(Array.isArray(workerList) ? workerList : []);

      const nextMap: Record<string, string> = {};
      for (const job of Array.isArray(jobList) ? jobList : []) {
        nextMap[job.id] = job.worker?.id ?? "";
      }
      setAssignMap(nextMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load jobs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest<JobRow>("/api/v1/admin/jobs", {
        method: "POST",
        body: {
          requestId: requestId.trim(),
          workerId: selectedWorkerId || undefined,
          notes: notes.trim() || undefined,
        },
      });
      setRequestId("");
      setSelectedWorkerId("");
      setNotes("");
      setMessage("Job created.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create job");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssign(jobId: string) {
    const workerId = assignMap[jobId];
    if (!workerId) {
      setError("Please select a worker before assigning.");
      return;
    }
    setAssigningId(jobId);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/jobs/${jobId}/assign`, {
        method: "POST",
        body: { workerId },
      });
      setMessage("Worker assigned.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to assign worker");
    } finally {
      setAssigningId(null);
    }
  }

  const filteredJobs =
    statusFilter === "ALL"
      ? jobs
      : jobs.filter((j) => j.status === statusFilter);

  const uniqueStatuses = Array.from(new Set(jobs.map((j) => j.status)));

  return (
    <main className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Jobs & Assignment</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
        >
          <option value="ALL">All Statuses ({jobs.length})</option>
          {uniqueStatuses.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <form
        onSubmit={handleCreateJob}
        className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-gray-200 p-4 md:grid-cols-4"
      >
        <input
          type="text"
          required
          placeholder="Request ID"
          value={requestId}
          onChange={(e) => setRequestId(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <select
          value={selectedWorkerId}
          onChange={(e) => setSelectedWorkerId(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">Assign Worker (Optional)</option>
          {workers.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name ?? w.phone} ({w.phone})
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {submitting ? "Creating..." : "Create Job"}
        </button>
      </form>

      {message ? (
        <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800">
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="mt-6 text-sm text-gray-600">Loading jobs...</p>
      ) : filteredJobs.length === 0 ? (
        <div className="mt-6 rounded-xl border border-gray-200 p-6 text-sm text-gray-600">
          No jobs found.
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3">Job No</th>
                <th className="px-4 py-3">Request</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Assign Worker</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.map((job) => (
                <tr key={job.id} className="border-t border-gray-200">
                  <td className="px-4 py-3 font-medium">{job.jobNumber}</td>
                  <td className="px-4 py-3">
                    {job.request.reference}
                    {job.request.service?.name
                      ? ` - ${job.request.service.name}`
                      : ""}
                  </td>
                  <td className="px-4 py-3">{job.request.customerName}</td>
                  <td className="px-4 py-3">{job.status}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={assignMap[job.id] ?? ""}
                        onChange={(e) =>
                          setAssignMap((prev) => ({
                            ...prev,
                            [job.id]: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Select worker</option>
                        {workers.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name ?? w.phone}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={assigningId === job.id}
                        onClick={() => handleAssign(job.id)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                      >
                        {assigningId === job.id ? "Assigning..." : "Assign"}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/jobs/${job.id}`}
                      className="text-indigo-600 hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}