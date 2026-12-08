"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";

type SettlementRow = {
  id: string;
  workerId: string;
  date: string;
  totalCash: string | number;
  totalUpi: string | number;
  totalCollected: string | number;
  status: string;
  note?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  worker?: {
    id: string;
    name: string | null;
    phone: string;
  } | null;
};

type WorkerOption = {
  id: string;
  name?: string | null;
  phone?: string | null;
};

const SETTLEMENT_STATUSES = [
  "ALL",
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
] as const;

function getSettlementBadgeClass(status?: string) {
  const s = (status ?? "").toUpperCase();
  if (s === "APPROVED") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (s === "REJECTED") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (s === "SUBMITTED") {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-gray-200 bg-gray-100 text-gray-700";
}

function formatDateHeading(isoDate: string) {
  return new Date(isoDate).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminSettlementsPage() {
  const [settlements, setSettlements] = useState<SettlementRow[]>([]);
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const todayStr = new Date().toISOString().slice(0, 10);
  const [workerId, setWorkerId] = useState("");
  const [dateInput, setDateInput] = useState(todayStr);
  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadSettlements = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query =
        statusFilter !== "ALL"
          ? `?status=${encodeURIComponent(statusFilter)}`
          : "";
      const [setData, workerData] = await Promise.all([
        adminOpsRequest<SettlementRow[]>(`/api/v1/admin/settlements${query}`),
        adminOpsRequest<WorkerOption[]>("/api/v1/admin/workers").catch(
          () => []
        ),
      ]);
      const setList = Array.isArray(setData) ? setData : [];
      const workerList = Array.isArray(workerData) ? workerData : [];
      setSettlements(setList);
      setWorkers(workerList);
      if (workerList.length > 0 && !workerId) {
        setWorkerId(workerList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load settlements"
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, workerId]);

  useEffect(() => {
    loadSettlements();
  }, [loadSettlements]);

  const totals = useMemo(() => {
    let totalCollected = 0;
    let totalCash = 0;
    let totalUpi = 0;
    let approvedCollected = 0;

    for (const s of settlements) {
      const col = Number(s.totalCollected || 0);
      totalCollected += col;
      totalCash += Number(s.totalCash || 0);
      totalUpi += Number(s.totalUpi || 0);
      if ((s.status ?? "").toUpperCase() === "APPROVED") {
        approvedCollected += col;
      }
    }

    return { totalCollected, totalCash, totalUpi, approvedCollected };
  }, [settlements]);

  async function handleGenerateSettlement(e: React.FormEvent) {
    e.preventDefault();
    if (!workerId || !dateInput) {
      setError("Please select both a worker and a date.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest("/api/v1/admin/settlements", {
        method: "POST",
        body: {
          workerId,
          date: dateInput,
          note: note.trim() || undefined,
        },
      });
      setNote("");
      setMessage(`Daily settlement synced for ${dateInput}.`);
      await loadSettlements();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to generate settlement"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveSettlement(id: string) {
    setSettlingId(id);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/settlements/${id}/settle`, {
        method: "POST",
      });
      setMessage("Settlement approved.");
      await loadSettlements();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to approve settlement"
      );
    } finally {
      setSettlingId(null);
    }
  }

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Collections & Settlements</h1>
          <p className="mt-1 text-sm text-gray-600">
            Reconcile daily confirmed cash and UPI collections per worker.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            {SETTLEMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === "ALL" ? "All Statuses" : st}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadSettlements}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs font-medium text-emerald-800">
            Total Confirmed Collected
          </p>
          <p className="mt-1 text-xl font-semibold text-emerald-900">
            ₹{totals.totalCollected.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Total Cash</p>
          <p className="mt-1 text-xl font-semibold text-gray-900">
            ₹{totals.totalCash.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Total UPI / Online</p>
          <p className="mt-1 text-xl font-semibold text-gray-900">
            ₹{totals.totalUpi.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <p className="text-xs font-medium text-indigo-800">
            Approved Settlements
          </p>
          <p className="mt-1 text-xl font-semibold text-indigo-900">
            ₹{totals.approvedCollected.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Sync / Generate Daily Settlement Form */}
      <form
        onSubmit={handleGenerateSettlement}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200 p-4 md:grid-cols-4"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Worker
          </label>
          <select
            required
            value={workerId}
            onChange={(e) => setWorkerId(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            <option value="">Select Worker</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name || w.phone || w.id}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Collection Date
          </label>
          <input
            type="date"
            required
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Note (optional)
          </label>
          <input
            type="text"
            placeholder="Cash handover / note..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {saving ? "Syncing..." : "Sync Daily Settlement"}
          </button>
        </div>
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
        <p className="text-sm text-gray-600">Loading settlements...</p>
      ) : settlements.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No daily settlement records found. Use the form above to generate one.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[1020px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Date & Worker</th>
                <th className="px-4 py-3 text-right">Cash</th>
                <th className="px-4 py-3 text-right">UPI / Online</th>
                <th className="px-4 py-3 text-right">Total Collected</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Note</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {settlements.map((s) => (
                <tr key={s.id} className="border-t border-gray-200">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">
                      {formatDateHeading(s.date)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {s.worker?.name || s.worker?.phone || s.workerId}
                    </p>
                  </td>

                  <td className="px-4 py-3 text-right text-gray-700">
                    ₹{Number(s.totalCash || 0).toFixed(2)}
                  </td>

                  <td className="px-4 py-3 text-right text-gray-700">
                    ₹{Number(s.totalUpi || 0).toFixed(2)}
                  </td>

                  <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                    ₹{Number(s.totalCollected || 0).toFixed(2)}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${getSettlementBadgeClass(
                        s.status
                      )}`}
                    >
                      {s.status}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-xs text-gray-600">
                    {s.note || "-"}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 text-xs">
                      <Link
                        href={`/settlements/${s.id}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        View
                      </Link>
                      {s.status !== "APPROVED" ? (
                        <button
                          type="button"
                          disabled={settlingId === s.id}
                          onClick={() => handleApproveSettlement(s.id)}
                          className="font-medium text-emerald-700 hover:underline disabled:opacity-50"
                        >
                          {settlingId === s.id ? "..." : "Approve"}
                        </button>
                      ) : null}
                    </div>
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