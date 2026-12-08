"use client";

import React, { useCallback, useEffect, useState } from "react";
import { adminOpsRequest } from "@/lib/ops-api";

type WorkerItem = {
  id: string;
  name: string | null;
  phone: string;
  status: string;
  createdAt: string;
};

export default function AdminWorkersPage() {
  const [workers, setWorkers] = useState<WorkerItem[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminOpsRequest<WorkerItem[]>("/api/v1/admin/workers");
      setWorkers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load workers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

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
        body: { name: name.trim(), phone: cleanPhone },
      });
      setName("");
      setPhone("");
      setMessage("Worker created.");
      await loadWorkers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create worker");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Workers</h1>

      <form
        onSubmit={handleCreateWorker}
        className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-gray-200 p-4 md:grid-cols-3"
      >
        <input
          type="text"
          required
          placeholder="Worker Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <input
          type="tel"
          required
          placeholder="10-digit Mobile (e.g. 9999999999)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create Worker"}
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
        <p className="mt-6 text-sm text-gray-600">Loading workers...</p>
      ) : workers.length === 0 ? (
        <div className="mt-6 rounded-xl border border-gray-200 p-6 text-sm text-gray-600">
          No workers found.
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Worker ID</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {workers.map((worker) => (
                <tr key={worker.id} className="border-t border-gray-200">
                  <td className="px-4 py-3 font-medium">
                    {worker.name ?? "-"}
                  </td>
                  <td className="px-4 py-3">{worker.phone}</td>
                  <td className="px-4 py-3">{worker.status}</td>
                  <td className="px-4 py-3 font-mono text-xs">{worker.id}</td>
                  <td className="px-4 py-3">
                    {new Date(worker.createdAt).toLocaleString()}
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