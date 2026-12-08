"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";
import { summarizePayments } from "@/lib/payment-summary";

type WorkerJobSummary = {
  id: string;
  status: string;
};

type WorkerPaymentSummary = {
  id: string;
  amount: string | number;
  method?: string | null;
  status?: string | null;
};

type WorkerItem = {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
  role: string;
  status: string;
  createdAt: string;
  _count?: {
    jobs?: number;
    collectedPayments?: number;
    settlements?: number;
  };
  jobs?: WorkerJobSummary[];
  collectedPayments?: WorkerPaymentSummary[];
};

export default function AdminWorkersPage() {
  const [workers, setWorkers] = useState<WorkerItem[]>([]);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const q = search.trim()
        ? `?search=${encodeURIComponent(search.trim())}`
        : "";
      const data = await adminOpsRequest<WorkerItem[]>(
        `/api/v1/admin/workers${q}`
      );
      setWorkers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load workers");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  const overview = useMemo(() => {
    let totalJobs = 0;
    let completedJobs = 0;
    const seenPayments = new Set<string>();
    const allPayments: WorkerPaymentSummary[] = [];

    for (const w of workers) {
      const wJobs = w.jobs ?? [];
      totalJobs += w._count?.jobs ?? wJobs.length;
      completedJobs += wJobs.filter(
        (j) => (j.status ?? "").toUpperCase() === "COMPLETED"
      ).length;

      for (const p of w.collectedPayments ?? []) {
        if (p.id && seenPayments.has(p.id)) continue;
        if (p.id) seenPayments.add(p.id);
        allPayments.push(p);
      }
    }

    const paySummary = summarizePayments(allPayments);
    return {
      totalJobs,
      completedJobs,
      confirmedCollected: paySummary.paidAmount,
    };
  }, [workers]);

  async function handleCreateWorker(e: React.FormEvent) {
    e.preventDefault();
    const cleanPhone = phone.trim();
    if (cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest<WorkerItem>("/api/v1/admin/workers", {
        method: "POST",
        body: {
          name: name.trim() || undefined,
          phone: cleanPhone,
          email: email.trim() || undefined,
        },
      });
      setName("");
      setPhone("");
      setEmail("");
      setMessage("Worker created.");
      await loadWorkers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create worker");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(w: WorkerItem) {
    setEditingId(w.id);
    setEditName(w.name ?? "");
    setEditPhone(w.phone ?? "");
    setEditEmail(w.email ?? "");
    setError("");
    setMessage("");
  }

  async function handleUpdateWorker(id: string) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest<WorkerItem>(`/api/v1/admin/workers/${id}`, {
        method: "PATCH",
        body: {
          name: editName.trim() || undefined,
          phone: editPhone.trim() || undefined,
          email: editEmail.trim() || undefined,
        },
      });
      setEditingId(null);
      setMessage("Worker updated.");
      await loadWorkers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update worker");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteWorker(id: string) {
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/workers/${id}`, {
        method: "DELETE",
      });
      setMessage("Worker deleted.");
      await loadWorkers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete worker");
    }
  }

  return (
    <main className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Workers</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage field technicians, assigned jobs, and payment collections.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search name, phone, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />
          <button
            type="button"
            onClick={loadWorkers}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Search
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Total Workers</p>
          <p className="mt-1 text-xl font-semibold">{workers.length}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Assigned Jobs</p>
          <p className="mt-1 text-xl font-semibold">{overview.totalJobs}</p>
        </div>
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <p className="text-xs text-indigo-800">Completed Jobs</p>
          <p className="mt-1 text-xl font-semibold text-indigo-900">
            {overview.completedJobs}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs text-emerald-800">Confirmed Collected</p>
          <p className="mt-1 text-xl font-semibold text-emerald-900">
            ₹{overview.confirmedCollected.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Create Worker Form */}
      <form
        onSubmit={handleCreateWorker}
        className="grid grid-cols-1 gap-4 rounded-2xl border border-gray-200 p-4 md:grid-cols-4"
      >
        <input
          type="text"
          placeholder="Worker Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <input
          type="tel"
          required
          placeholder="10-digit Mobile"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <input
          type="email"
          placeholder="Email (optional)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Add Worker"}
        </button>
      </form>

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
        <p className="text-sm text-gray-600">Loading workers...</p>
      ) : workers.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No workers found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Jobs</th>
                <th className="px-4 py-3">Collected (Paid)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {workers.map((w) => {
                const isEditing = editingId === w.id;
                const jobsCount = w._count?.jobs ?? w.jobs?.length ?? 0;
                const completedCount = (w.jobs ?? []).filter(
                  (j) => (j.status ?? "").toUpperCase() === "COMPLETED"
                ).length;
                const paySummary = summarizePayments(w.collectedPayments ?? []);

                return (
                  <tr key={w.id} className="border-t border-gray-200">
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                        />
                      ) : (
                        <div>
                          <p className="font-medium text-gray-900">
                            {w.name || "Worker"}
                          </p>
                          <p className="font-mono text-[11px] text-gray-500">
                            WRK-{w.id.slice(-6).toUpperCase()}
                          </p>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                        />
                      ) : (
                        w.phone
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                        />
                      ) : (
                        w.email ?? "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{jobsCount}</span>
                      <span className="ml-1.5 text-xs text-gray-500">
                        ({completedCount} done)
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      ₹{paySummary.paidAmount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        {w.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/workers/${w.id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          View
                        </Link>
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateWorker(w.id)}
                              className="font-medium text-emerald-700 hover:underline"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="text-gray-600 hover:underline"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(w)}
                              className="text-gray-800 hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteWorker(w.id)}
                              className="text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </>
                        )}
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