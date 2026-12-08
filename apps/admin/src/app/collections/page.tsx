"use client";

import React, { useCallback, useEffect, useState } from "react";
import { adminOpsRequest } from "@/lib/ops-api";

type CollectionRecord = {
  id: string;
  paymentNumber: string;
  amount: string;
  method: string;
  paidAt: string | null;
  collectedBy: { id: string; name: string | null; phone: string } | null;
  request: { reference: string } | null;
  job: { jobNumber: string } | null;
};

type CollectionsResponse = {
  payments: CollectionRecord[];
  totalCash: string;
  totalUpi: string;
  totalCollected: string;
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function AdminCollectionsPage() {
  const [date, setDate] = useState(todayIso());
  const [workerId, setWorkerId] = useState("");
  const [data, setData] = useState<CollectionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCollections = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (date) params.set("date", date);
      if (workerId.trim()) params.set("workerId", workerId.trim());
      const query = params.toString() ? `?${params.toString()}` : "";
      const res = await adminOpsRequest<CollectionsResponse>(
        `/api/v1/admin/payments/collections${query}`
      );
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load collections"
      );
    } finally {
      setLoading(false);
    }
  }, [date, workerId]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const records = Array.isArray(data?.payments) ? data.payments : [];

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Worker Collections</h1>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 p-4">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Worker ID (optional)"
          value={workerId}
          onChange={(e) => setWorkerId(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <button
          type="button"
          onClick={loadCollections}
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

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-600">Cash</p>
          <p className="mt-1 text-lg font-semibold">
            ₹{data?.totalCash ?? "0.00"}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-600">UPI</p>
          <p className="mt-1 text-lg font-semibold">
            ₹{data?.totalUpi ?? "0.00"}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-600">Total Collected</p>
          <p className="mt-1 text-lg font-semibold">
            ₹{data?.totalCollected ?? "0.00"}
          </p>
        </div>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-gray-600">Loading collections...</p>
      ) : records.length === 0 ? (
        <div className="mt-6 rounded-xl border border-gray-200 p-6 text-sm text-gray-600">
          No collection records for the selected filter.
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3">Payment No</th>
                <th className="px-4 py-3">Job / Request</th>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Paid At</th>
                <th className="px-4 py-3">Amount</th>
              </tr>
            </thead>
            <tbody>
              {records.map((payment) => (
                <tr key={payment.id} className="border-t border-gray-200">
                  <td className="px-4 py-3 font-medium">
                    {payment.paymentNumber}
                  </td>
                  <td className="px-4 py-3">
                    {payment.job?.jobNumber ?? payment.request?.reference ?? "-"}
                  </td>
                  <td className="px-4 py-3">
                    {payment.collectedBy?.name ??
                      payment.collectedBy?.phone ??
                      "-"}
                  </td>
                  <td className="px-4 py-3">{payment.method}</td>
                  <td className="px-4 py-3">
                    {payment.paidAt
                      ? new Date(payment.paidAt).toLocaleString()
                      : "-"}
                  </td>
                  <td className="px-4 py-3">₹{payment.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}