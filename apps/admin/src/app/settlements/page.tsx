// apps/admin/src/app/settlements/page.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { adminOpsRequest } from "@/lib/ops-api";

type SettlementItem = {
  id: string;
  date: string;
  totalCash: string;
  totalUpi: string;
  totalCollected: string;
  status: string;
  worker?: {
    id: string;
    name: string | null;
    phone: string;
  } | null;
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function AdminSettlementsPage() {
  const [date, setDate] = useState(todayIso());
  const [settlements, setSettlements] = useState<SettlementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSettlements = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = date ? `?date=${encodeURIComponent(date)}` : "";
      const list = await adminOpsRequest<SettlementItem[]>(
        `/api/v1/admin/settlements${query}`
      );
      setSettlements(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load settlements"
      );
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadSettlements();
  }, [loadSettlements]);

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Daily Settlements</h1>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 p-4">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <button
          type="button"
          onClick={loadSettlements}
          className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Filter
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="mt-6 text-sm text-gray-600">Loading settlements...</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Cash</th>
                <th className="px-4 py-3">UPI</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {settlements.map((item) => (
                <tr key={item.id} className="border-t border-gray-200">
                  <td className="px-4 py-3">{String(item.date).slice(0, 10)}</td>
                  <td className="px-4 py-3">
                    {item.worker?.name ?? item.worker?.phone ?? "-"}
                  </td>
                  <td className="px-4 py-3">₹{item.totalCash}</td>
                  <td className="px-4 py-3">₹{item.totalUpi}</td>
                  <td className="px-4 py-3 font-medium">₹{item.totalCollected}</td>
                  <td className="px-4 py-3">{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}